import { afterEach, describe, expect, it } from "vitest";
import { alignDays, dayToDate, isoDay, localDay } from "./github-calendar";

// a 3-week grid is enough to test (the site uses 53); 2026-11-14 is a Saturday
const SAT = isoDay("2026-11-14")!;
const grid = () => [
  [1, 1, 1, 1, 1, 1, 1],
  [2, 2, 2, 2, 2, 2, 2],
  [3, 3, 3, 3, 3, 3, 3],
];
const levels = (g: ReturnType<typeof alignDays>) => g.map((w) => w.map((c) => c.level));
const iso = (day: number) => dayToDate(day).toISOString().slice(0, 10);

describe("alignDays", () => {
  it("same day as the snapshot: nothing changes, and each cell has its date", () => {
    const g = alignDays(grid(), undefined, SAT, SAT);
    expect(levels(g)).toEqual(grid());
    expect(iso(g[2][6].day)).toBe("2026-11-14");
    expect(iso(g[0][0].day)).toBe("2026-10-25");
  });

  it("a new week started (Sunday): shifts one column and draws only today", () => {
    const g = levels(alignDays(grid(), undefined, SAT, SAT + 1));
    expect(g[0]).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(g[1]).toEqual([3, 3, 3, 3, 3, 3, 3]);
    expect(g[2]).toEqual([0, null, null, null, null, null, null]);
  });

  it("days after the snapshot are empty with an unknown count", () => {
    const wed = isoDay("2026-11-11")!;
    const g = alignDays([[1, 1, 1, 1, 1, 1, 1], [2, 2, 2, 2, null, null, null]], [[5, 5, 5, 5, 5, 5, 5], [1, 0, 2, 3, null, null, null]], wed, wed + 2);
    expect(g[1].map((c) => c.level)).toEqual([2, 2, 2, 2, 0, 0, null]);
    expect(g[1].map((c) => c.count)).toEqual([1, 0, 2, 3, null, null, null]);
  });

  it("keeps days before the calendar start out", () => {
    const g = levels(alignDays([[null, null, 5, 5, 5, 5, 5], [1, 1, 1, 1, 1, 1, 1]], undefined, SAT, SAT));
    expect(g[0]).toEqual([null, null, 5, 5, 5, 5, 5]);
  });

  it("a visitor behind the snapshot's date (time zone or clock) sees the snapshot as is", () => {
    expect(levels(alignDays(grid(), undefined, SAT, SAT - 2))).toEqual(grid());
  });

  it("across the new year: the columns shift and the dates follow", () => {
    const dec31 = isoDay("2026-12-31")!; // a Thursday
    const weeks = [...grid().slice(0, 2), [3, 3, 3, 3, 3, null, null]];
    const g = alignDays(weeks, weeks, dec31, isoDay("2027-01-03")!); // Sunday
    expect(levels(g)[2]).toEqual([0, null, null, null, null, null, null]);
    expect(iso(g[2][0].day)).toBe("2027-01-03");
    expect(iso(g[1][4].day)).toBe("2026-12-31");
    expect(g[1][4].count).toBe(3);
    expect(levels(g)[1]).toEqual([3, 3, 3, 3, 3, 0, 0]); // Fri and Sat after the snapshot
  });
});

describe("localDay", () => {
  const tz = process.env.TZ;
  afterEach(() => {
    process.env.TZ = tz;
  });

  it("ignores the time of day", () => {
    expect(localDay(new Date(2026, 10, 14, 0, 1))).toBe(localDay(new Date(2026, 10, 14, 23, 59)));
  });

  it("is the visitor's calendar date across DST changes and time zones", () => {
    process.env.TZ = "America/New_York";
    // spring forward (2026-03-08 02:00 → 03:00) and fall back (2026-11-01 02:00 → 01:00)
    expect(iso(localDay(new Date(2026, 2, 8, 0, 30)))).toBe("2026-03-08");
    expect(iso(localDay(new Date(2026, 2, 8, 23, 30)))).toBe("2026-03-08");
    expect(localDay(new Date(2026, 2, 9, 0, 0)) - localDay(new Date(2026, 2, 8, 0, 0))).toBe(1);
    expect(iso(localDay(new Date(2026, 10, 1, 23, 59)))).toBe("2026-11-01");
    // the same instant is a different day for visitors in different places
    const instant = new Date("2027-01-01T02:00:00Z");
    expect(iso(localDay(instant))).toBe("2026-12-31");
    process.env.TZ = "Asia/Tokyo";
    expect(iso(localDay(instant))).toBe("2027-01-01");
  });
});

describe("isoDay", () => {
  it("parses YYYY-MM-DD and rejects anything else", () => {
    expect(iso(isoDay("2024-02-29")!)).toBe("2024-02-29");
    expect(isoDay("14/11/2026")).toBeNull();
    expect(isoDay(undefined)).toBeNull();
  });
});
