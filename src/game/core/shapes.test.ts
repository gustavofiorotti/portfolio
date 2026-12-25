// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSim, NO_INPUT, step, type Input, type Sim } from "./sim";
import { DOCK_SLEEPS, STEP } from "./tuning";
import type { LevelData } from "./types";

const level = (over: Partial<LevelData>): LevelData => ({
  width: 80, solids: [{ x: -20, y: -6, w: 100, h: 6, kind: "ground" }], hazards: [], boxes: [], crumbles: [], doors: [], plates: [], rollers: [], chases: [],
  fans: [], lifts: [], switches: [], phantoms: [], veils: [], tokens: [], checkpoints: [], sections: [], start: { x: 0, y: 0 }, bobby: { x: 1e6, y: 0 }, ...over,
});
const run = (sim: Sim, seconds: number, input: Partial<Input> = {}, each?: () => void) => {
  for (let t = 0; t < seconds; t += STEP) {
    step(sim, { ...NO_INPUT, ...input });
    each?.();
  }
};

describe("the dock", () => {
  const dock = { id: "d", x: 2, y: 0, n: 10, w: 1.25, rise: 1.7 };
  it("is flush with the floor until he runs on it, then carries him up without a jolt", () => {
    const sim = createSim(level({ docks: [dock] }));
    let last = 0, most = 0;
    run(sim, 2.6, { right: true }, () => {
      const { y, grounded } = sim.view.gufi;
      expect(grounded).toBe(true);
      most = Math.max(most, Math.abs(y - last));
      last = y;
    });
    expect(last).toBeCloseTo(1.7, 1);
    expect(most).toBeLessThan(0.05);
    // the nearest the most
    const { tops } = sim.view.docks[0];
    const under = Math.floor((sim.view.gufi.x - dock.x) / dock.w);
    expect(tops[under]).toBeGreaterThan(tops[under - 2]);
    expect(tops[under]).toBeGreaterThan(tops[under + 2]);
  });
  it("puts down gently whoever stops", () => {
    const sim = createSim(level({ docks: [dock] }));
    run(sim, 2.2, { right: true });
    expect(sim.view.gufi.y).toBeGreaterThan(1.2);
    run(sim, DOCK_SLEEPS + 0.6, {}, () => expect(sim.view.gufi.grounded).toBe(true));
    expect(sim.view.gufi.y).toBeCloseTo(0, 5);
  });
  it("lets him out at both ends, and in again", () => {
    const sim = createSim(level({ docks: [dock] }));
    run(sim, 5, { right: true });
    expect(sim.view.gufi.x).toBeGreaterThan(16);
    run(sim, 8, { left: true });
    expect(sim.view.gufi.x).toBeLessThan(0);
    expect(sim.view.gufi.y).toBe(0);
  });
});

it("a tube holds him only while it is lit, and never lights around him", () => {
  const sim = createSim(level({ solids: [{ x: -20, y: -10, w: 100, h: 6, kind: "ground" }], start: { x: 0, y: 0 }, tubes: [{ id: "t", x: -1, y: -0.3, w: 2, h: 0.3, period: 2, onFor: 1 }] }));
  run(sim, 0.9);
  expect(sim.view.gufi.y).toBe(0);
  expect(sim.view.tubes[0].left).toBeLessThan(0.15);
  run(sim, 0.4);
  expect(sim.view.gufi.y).toBeLessThan(-0.5);
  sim.view.gufi.y = -0.5;
  Object.assign(sim.view.gufi, { vy: 0 });
  sim.view.time = 1.98;
  step(sim, NO_INPUT);
  step(sim, NO_INPUT);
  expect(sim.view.tubes[0].on).toBe(false);
});

describe("the icons that turn", () => {
  const bar = (y: number, w = 2) => ({ x: -1, y, w, h: 0.3 });
  it("opens with his head, for a while", () => {
    const sim = createSim(level({ morphs: [{ id: "m", look: "menu", by: "head", holds: 2, parts: [{ off: bar(2), on: bar(2.4) }, { off: null, on: { x: 3, y: 1, w: 2, h: 0.3 } }] }] }));
    run(sim, 0.5, { jump: true });
    expect(sim.view.morphs[0].on).toBe(true);
    run(sim, 1);
    expect(sim.view.morphs[0].turn).toBe(1);
    run(sim, 2);
    expect(sim.view.morphs[0].on).toBe(false);
  });
  it("turns under his feet and takes him up with it, for as long as he stays", () => {
    const sim = createSim(level({ start: { x: 0, y: 1 }, morphs: [{ id: "m", look: "plus", by: "feet", holds: 1, delay: 0.4, stays: true, parts: [{ off: bar(0.7), on: bar(1.6) }] }] }));
    run(sim, 0.3);
    expect(sim.view.morphs[0]).toMatchObject({ on: false, shaking: true });
    run(sim, 3);
    expect(sim.view.morphs[0].on).toBe(true);
    expect(sim.view.gufi.y).toBeCloseTo(1.9);
    run(sim, 2.5, { right: true });
    expect(sim.view.morphs[0]).toMatchObject({ on: false, turn: 0 });
  });
});

it("thick glass takes no notice of him, only of a box", () => {
  const pane = { id: "g", x: 2, y: -0.3, w: 3, h: 0.3, look: "glass" as const, thick: true };
  const solids: LevelData["solids"] = [{ x: -20, y: -6, w: 22, h: 6, kind: "ground" }, { x: 5, y: -6, w: 20, h: 6, kind: "ground" }, { x: 2, y: -6, w: 3, h: 3, kind: "ground" }];
  const alone = createSim(level({ solids, crumbles: [pane], start: { x: 3.5, y: 0 } }));
  run(alone, 3);
  expect(alone.view.crumbles[0].broken).toBe(false);
  const pushed = createSim(level({ solids, crumbles: [pane], boxes: [{ id: "b", x: 0.7, y: 0, w: 1.2, h: 1.2 }] }));
  run(pushed, 2, { right: true });
  expect(pushed.view.crumbles[0].broken).toBe(true);
});
