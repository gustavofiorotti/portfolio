// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JOURNEY } from "../journey";

const { extras = [], solids, hazards, chases } = JOURNEY;
/** Those in the air, or tied to nothing on the floor. */
const flying = new Set(["cable-spark", "cursor-light", "cursor-wind", "cursor-home", "draft-below"]);

describe("the story", () => {
  it("has every scene once", () => {
    expect(extras.length).toBeGreaterThan(25);
    expect(new Set(extras.map((e) => e.id)).size).toBe(extras.length);
  });

  it("stands what stays on a floor, and nothing where he is busy with a danger", () => {
    for (const e of extras) {
      if (flying.has(e.kind)) continue;
      expect(solids.some((s) => e.x >= s.x && e.x <= s.x + s.w && Math.abs(s.y + s.h - e.y) < 0.05), `${e.id} on a floor`).toBe(true);
      if (chases.some((c) => e.x > c.triggerX && e.x < c.endX)) continue; // running with him is the point
      expect(hazards.some((h) => e.x > h.x - 0.8 && e.x < h.x + h.w + 0.8 && h.y + h.h > e.y - 1 && h.y < e.y + 1), `${e.id} by a danger`).toBe(false);
    }
  });

  it("shows Bobby only once before the end", () => {
    expect(extras.filter((e) => e.kind === "bobby-far")).toHaveLength(1);
  });
});
