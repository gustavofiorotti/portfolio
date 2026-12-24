import { describe, expect, it } from "vitest";
import { createSim, snapshot } from "../core/sim";
import { DEAD_TIME } from "../core/tuning";
import type { Fate } from "../core/types";
import { JOURNEY } from "../levels/journey";
import { dying, newPress, press } from "./dying";

const view = snapshot(createSim(JOURNEY));
const FATES: Fate[] = ["fall", "shock", "crush", "dark"];

describe("how he goes", () => {
  it("has the black shut before he is put back, and falls out of the picture before that", () => {
    expect(dying("fall", 0.75, 12, 1, false).y).toBeLessThan(-14);
    for (const fate of FATES) {
      expect(dying(fate, 0, 8, 1, false).shut).toBe(0);
      expect(dying(fate, DEAD_TIME[fate], 8, 1, false).shut).toBe(1);
    }
  });

  it("burns in the current, more and more, and drops when it lets go", () => {
    const at = (t: number) => dying("shock", t, 0, 1, false);
    expect(at(0.7).charge).toBeGreaterThan(0.5);
    expect(at(0.7).y).toBeGreaterThan(0.3);
    expect(at(1.3).burn).toBeGreaterThan(at(0.6).burn);
    expect(at(1.7)).toMatchObject({ charge: 0, burn: 1, smoke: 1 });
    expect(at(1.7).y).toBeCloseTo(0);
  });

  it("goes flat as the roller comes over him, and is a sheet that lands on the floor", () => {
    const p = newPress(0);
    const heights: number[] = [];
    for (let x = 0.75; x > -1; x -= 3.4 / 60) {
      const rollers = [{ id: "r", x, y: 0.35, active: true }];
      press(p, { ...view, gufi: { ...view.gufi, x: 0, y: 0, dead: true }, rollers }, 0.35, 1 / 60);
      heights.push(p.low);
    }
    expect(heights[0]).toBeGreaterThan(0.8);
    expect(Math.min(...heights)).toBeLessThan(0.12);
    p.free = 0.6;
    expect(dying("crush", 1, 0, 1, false, p).sheet!.d).toBeLessThan(0.1); // thin as paper, facing us
    p.free = 1.4;
    const down = dying("crush", 1.8, 0, 1, false, p);
    expect(down.y).toBeCloseTo(0, 1);
    expect(down.sheet!.h).toBeLessThan(0.1);
  });

  it("only goes black with reduced motion", () => {
    for (const fate of FATES) expect(dying(fate, 0.5, 8, 1, true)).toMatchObject({ x: 0, y: 0, tall: 1, bristle: 0, charge: 0, burn: 0, sheet: null });
  });
});
