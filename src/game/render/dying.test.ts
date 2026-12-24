import { describe, expect, it } from "vitest";
import { createSim, snapshot } from "../core/sim";
import { DEAD_TIME } from "../core/tuning";
import type { Fate } from "../core/types";
import { JOURNEY } from "../levels/journey";
import { dying, newPress, press, pressBox } from "./dying";

const view = snapshot(createSim(JOURNEY));
const FATES: Fate[] = ["fall", "shock", "crush", "box", "dark"];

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

  it("goes flat as the roller comes over him, and is a sheet of paper that goes down past the floor, in front of it", () => {
    const p = newPress(0);
    const heights: number[] = [];
    for (let x = 0.75; x > -1; x -= 3.4 / 60) {
      const rollers = [{ id: "r", x, y: 0.35, active: true }];
      press(p, { ...view, gufi: { ...view.gufi, x: 0, y: 0, dead: true }, rollers }, 0.35, 1 / 60);
      heights.push(p.low);
    }
    expect(heights[0]).toBeGreaterThan(0.8);
    expect(Math.min(...heights)).toBeLessThan(0.12);
    const at = (free: number) => dying("crush", 1, 0, 1, false, { ...p, free });
    expect(at(0.01)).toMatchObject({ gone: true, sheet: null });
    expect(at(0.01).paper!.y).toBeLessThan(0.1);
    expect(at(0.8).paper!.y).toBeGreaterThan(0.7);
    for (let u = 0.02; u < 2.9; u += 0.02) if (at(u).paper!.y < 0) expect(at(u).paper!.z).toBeGreaterThan(2.4);
    // under the floor before the black shuts
    expect(at(2.3).paper!.y).toBeLessThan(-2);
  });

  it("lies flat under a box for a moment before the sheet gets out from under it", () => {
    const level = { ...JOURNEY, boxes: [{ id: "b", x: -0.6, y: 2, w: 1.2, h: 1.2 }] };
    const p = newPress(0);
    const under = (y: number) => pressBox(p, { ...view, gufi: { ...view.gufi, x: 0, y: 0, dead: true, fate: "box" }, boxes: [{ id: "b", x: -0.6, y }] }, level, 1 / 60);
    under(0.5);
    expect(p).toMatchObject({ low: 0.5, free: 0 });
    for (let i = 0; i < 10; i++) under(0);
    expect(p.low).toBeLessThan(0.1);
    expect(p.free).toBe(0);
    for (let i = 0; i < 40; i++) under(0);
    expect(dying("box", 0.8, 0, 1, false, p).paper!.z).toBeGreaterThan(0.5);
  });

  it("is drawn over in chalk by the dark, colour first, and rubbed out", () => {
    const at = (t: number) => dying("dark", t, 0, 1, false);
    expect(at(0.5).drained).toBe(1);
    expect(at(1.4)).toMatchObject({ gone: true, chalk: { drawn: 1, rubbed: 0 } });
    expect(at(2.8).chalk!.rubbed).toBe(1);
  });

  it("only goes black with reduced motion", () => {
    for (const fate of FATES) expect(dying(fate, 0.5, 8, 1, true)).toMatchObject({ x: 0, y: 0, tall: 1, bristle: 0, charge: 0, burn: 0, sheet: null, paper: null, chalk: null, gone: false });
  });
});
