// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { levelFromGitHub, run, sameData, toContributions } from "./fetch-github-contributions.mjs";

type Day = { weekday: number; contributionLevel: string; contributionCount?: number; date?: string };

function response(weeks: Day[][], total = 10) {
  return {
    data: {
      user: {
        contributionsCollection: {
          contributionCalendar: {
            totalContributions: total,
            weeks: weeks.map((contributionDays) => ({ contributionDays })),
          },
        },
      },
    },
  };
}

const fullWeek = (level = "NONE"): Day[] =>
  Array.from({ length: 7 }, (_, weekday) => ({ weekday, contributionLevel: level }));

const silentLog = { info: vi.fn(), warn: vi.fn() };

describe("levelFromGitHub", () => {
  it("maps the ContributionLevel enum to 0-4", () => {
    expect(levelFromGitHub("NONE")).toBe(0);
    expect(levelFromGitHub("FIRST_QUARTILE")).toBe(1);
    expect(levelFromGitHub("SECOND_QUARTILE")).toBe(2);
    expect(levelFromGitHub("THIRD_QUARTILE")).toBe(3);
    expect(levelFromGitHub("FOURTH_QUARTILE")).toBe(4);
  });

  it("treats unknown levels as 0", () => {
    expect(levelFromGitHub("SOMETHING_NEW")).toBe(0);
    expect(levelFromGitHub(undefined)).toBe(0);
  });
});

describe("toContributions", () => {
  const fetchedAt = new Date("2026-11-13T12:00:00Z");

  it("returns total, ISO fetchedAt and 53 weeks of 7 days", () => {
    const weeks = Array.from({ length: 53 }, () => fullWeek("SECOND_QUARTILE"));
    const data = toContributions(response(weeks, 46), fetchedAt);

    expect(data.total).toBe(46);
    expect(data.fetchedAt).toBe("2026-11-13T12:00:00.000Z");
    expect(data.weeks).toHaveLength(53);
    expect(data.weeks.every((w) => w.length === 7 && w.every((d) => d === 2))).toBe(true);
  });

  it("places days of partial weeks by weekday and leaves days outside the calendar null", () => {
    const first: Day[] = [
      { weekday: 5, contributionLevel: "FOURTH_QUARTILE" },
      { weekday: 6, contributionLevel: "FIRST_QUARTILE" },
    ];
    const last: Day[] = [
      { weekday: 0, contributionLevel: "THIRD_QUARTILE" },
      { weekday: 1, contributionLevel: "NONE" },
    ];
    const weeks = [first, ...Array.from({ length: 51 }, () => fullWeek()), last];
    const data = toContributions(response(weeks), fetchedAt);

    expect(data.weeks[0]).toEqual([null, null, null, null, null, 4, 1]);
    expect(data.weeks[52]).toEqual([3, 0, null, null, null, null, null]);
  });

  it("keeps each day's count and GitHub's date of the last day", () => {
    const last: Day[] = [
      { weekday: 0, contributionLevel: "THIRD_QUARTILE", contributionCount: 9, date: "2026-11-08" },
      { weekday: 1, contributionLevel: "NONE", contributionCount: 0, date: "2026-11-09" },
    ];
    const weeks = [...Array.from({ length: 52 }, () => fullWeek()), last];
    const data = toContributions(response(weeks), fetchedAt);

    expect(data.lastDate).toBe("2026-11-09");
    expect(data.counts).toHaveLength(53);
    expect(data.counts[52]).toEqual([9, 0, null, null, null, null, null]);
    expect(data.counts[0]).toEqual([null, null, null, null, null, null, null]); // no count given
  });

  it("keeps the most recent 53 weeks when GitHub returns more", () => {
    const weeks = [fullWeek("FOURTH_QUARTILE"), ...Array.from({ length: 53 }, () => fullWeek())];
    const data = toContributions(response(weeks), fetchedAt);

    expect(data.weeks).toHaveLength(53);
    expect(data.weeks.flat().every((d) => d === 0)).toBe(true);
  });

  it("pads missing leading weeks with null when GitHub returns fewer", () => {
    const data = toContributions(response([fullWeek("FIRST_QUARTILE")]), fetchedAt);

    expect(data.weeks).toHaveLength(53);
    expect(data.weeks[0]).toEqual([null, null, null, null, null, null, null]);
    expect(data.weeks[52]).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it("throws with the GraphQL error message on an unexpected response", () => {
    expect(() => toContributions({ errors: [{ message: "Could not resolve user" }] })).toThrow(
      "Could not resolve user",
    );
    expect(() => toContributions({})).toThrow("unexpected response shape");
  });
});

describe("sameData", () => {
  const weeks = [[0, 1, 2, 3, 4, 0, 0]];

  it("ignores fetchedAt", () => {
    expect(sameData({ total: 1, fetchedAt: "a", weeks }, { total: 1, fetchedAt: "b", weeks })).toBe(true);
  });

  it("detects a different total, calendar, counts or last date", () => {
    expect(sameData({ total: 1, weeks }, { total: 2, weeks })).toBe(false);
    expect(sameData({ total: 1, weeks, counts: [[1]] }, { total: 1, weeks, counts: [[2]] })).toBe(false);
    expect(sameData({ total: 1, weeks, lastDate: "2026-11-13" }, { total: 1, weeks, lastDate: "2026-11-14" })).toBe(false);
    expect(sameData({ total: 1, weeks }, { total: 1, weeks: [[0, 0, 0, 0, 0, 0, 0]] })).toBe(false);
  });
});

describe("run (fallback)", () => {
  const okFetch = vi.fn(async () =>
    new Response(JSON.stringify(response(Array.from({ length: 53 }, () => fullWeek()), 7))),
  );

  it("skips without a token and does not touch the file", async () => {
    const write = vi.fn();
    const fetchImpl = vi.fn();

    await expect(run({ token: "", write, fetchImpl, log: silentLog })).resolves.toBe("skipped");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it("keeps the snapshot on a network error", async () => {
    const write = vi.fn();
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });

    await expect(run({ token: "t", write, fetchImpl, log: silentLog })).resolves.toBe("kept");
    expect(write).not.toHaveBeenCalled();
  });

  it("keeps the snapshot on an HTTP error", async () => {
    const write = vi.fn();
    const fetchImpl = vi.fn(async () => new Response("Bad credentials", { status: 401 }));

    await expect(run({ token: "t", write, fetchImpl, log: silentLog })).resolves.toBe("kept");
    expect(write).not.toHaveBeenCalled();
  });

  it("keeps the snapshot when GitHub answers with GraphQL errors", async () => {
    const write = vi.fn();
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ errors: [{ message: "nope" }] })));

    await expect(run({ token: "t", write, fetchImpl, log: silentLog })).resolves.toBe("kept");
    expect(write).not.toHaveBeenCalled();
  });

  const missingFile = vi.fn(async () => {
    throw Object.assign(new Error("ENOENT"), { code: "ENOENT" });
  });

  it("does not rewrite the file when total and weeks are unchanged", async () => {
    const write = vi.fn();
    const current = {
      total: 7,
      fetchedAt: "2026-01-01T00:00:00.000Z",
      lastDate: null,
      weeks: Array.from({ length: 53 }, () => [0, 0, 0, 0, 0, 0, 0]),
      counts: Array.from({ length: 53 }, () => new Array(7).fill(null)),
    };
    const read = vi.fn(async () => JSON.stringify(current));

    await expect(run({ token: "t", write, read, fetchImpl: okFetch, log: silentLog })).resolves.toBe("unchanged");
    expect(write).not.toHaveBeenCalled();
  });

  it("rewrites the file when the calendar changes", async () => {
    const write = vi.fn();
    const weeks = Array.from({ length: 53 }, () => [0, 0, 0, 0, 0, 0, 0]);
    weeks[52][3] = 2;
    const read = vi.fn(async () => JSON.stringify({ total: 7, fetchedAt: "x", weeks }));

    await expect(run({ token: "t", write, read, fetchImpl: okFetch, log: silentLog })).resolves.toBe("updated");
    expect(write).toHaveBeenCalledOnce();
  });

  it("writes the converted JSON when the request succeeds", async () => {
    const write = vi.fn();

    await expect(
      run({ token: "t", outputPath: "/tmp/out.json", write, read: missingFile, fetchImpl: okFetch, log: silentLog }),
    ).resolves.toBe("updated");
    expect(write).toHaveBeenCalledOnce();
    const [path, content] = write.mock.calls[0];
    expect(path).toBe("/tmp/out.json");
    const json = JSON.parse(content);
    expect(json.total).toBe(7);
    expect(json.weeks).toHaveLength(53);
  });
});
