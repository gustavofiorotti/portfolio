import { describe, expect, it } from "vitest";
import { JOURNEY } from "../levels/journey";
import { route } from "./cable";

describe("the cable to Bobby", () => {
  const all = route(JOURNEY);

  it("goes from the page to Bobby in one piece, past every checkpoint, whichever way the level turns", () => {
    expect(Math.abs(all[all.length - 1].x - JOURNEY.bobby.x)).toBeLessThan(2);
    all.slice(1).forEach((p, i) => expect(p.distanceTo(all[i])).toBeLessThan(2.5));
    for (const c of JOURNEY.checkpoints) expect(Math.min(...all.map((p) => Math.hypot(p.x - c.x, p.y - c.y)))).toBeLessThan(8);
  });

  it("never goes into a hidden place: that is the clue", () => {
    const inside = JOURNEY.veils.filter((v) => all.some((p) => p.x > v.x && p.x < v.x + v.w && p.y > v.y && p.y < v.y + v.h));
    expect(inside.map((v) => v.id)).toEqual([]);
  });
});
