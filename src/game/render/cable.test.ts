import { describe, expect, it } from "vitest";
import { JOURNEY } from "../levels/journey";
import { hooks, route } from "./cable";

describe("the cable to Bobby", () => {
  it("runs from where he lands to Bobby, always forward and in sight", () => {
    const all = hooks(JOURNEY);
    expect(Math.abs(all[0][0] - JOURNEY.start.x)).toBeLessThan(8);
    expect(Math.abs(all[all.length - 1][0] - JOURNEY.bobby.x)).toBeLessThan(3);
    all.slice(1).forEach(([x], i) => {
      expect(x).toBeGreaterThan(all[i][0]);
      expect(x - all[i][0]).toBeLessThan(21);
    });
  });

  it("never goes into a hidden place: that is the clue", () => {
    const inside = (JOURNEY.veils ?? []).filter((v) => route(JOURNEY).some((p) => p.x > v.x && p.x < v.x + v.w && p.y > v.y && p.y < v.y + v.h));
    expect(inside.map((v) => v.id)).toEqual([]);
  });
});
