import { describe, expect, it } from "vitest";
import { FIRST_LEVEL } from "../levels/first";
import { createSim, NO_INPUT, respawn, step, type Input, type Sim } from "./sim";
import type { LevelData } from "./types";

const RIGHT: Input = { ...NO_INPUT, right: true };
const run = (sim: Sim, input: Input, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(sim, input);
};
const flat = (over: Partial<LevelData> = {}): LevelData => ({
  ...FIRST_LEVEL,
  solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }],
  hazards: [], boxes: [], tokens: [], checkpoints: [{ id: "s", x: 0, y: 0 }], start: { x: 0, y: 0 }, ...over,
});

describe("switch and phantoms", () => {
  const level = flat({
    switches: [{ id: "w", x: 3, y: 0.4, w: 0.4, h: 0.8, circuit: "a" }],
    phantoms: [
      { id: "off", x: 10, y: 0, w: 0.5, h: 4, circuit: "a", when: false },
      { id: "on", x: 14, y: 0, w: 0.5, h: 4, circuit: "a", when: true },
    ],
    checkpoints: [{ id: "s", x: 0, y: 0 }, { id: "b", x: 6, y: 0 }],
  });
  const solid = (sim: Sim) => sim.view.phantoms.map((p) => p.solid);
  it("flips once per touch, whatever time he stays", () => {
    const sim = createSim(level);
    expect(solid(sim)).toEqual([true, false]);
    while (sim.view.gufi.x < 3) step(sim, RIGHT);
    run(sim, NO_INPUT, 0.5);
    expect(sim.view.switches[0].on).toBe(true);
    expect(solid(sim)).toEqual([false, true]);
    run(sim, RIGHT, 5);
    expect(sim.view.gufi.x).toBeCloseTo(13.6);
  });
  it("comes back from a checkpoint as it was there", () => {
    const sim = createSim(level);
    run(sim, RIGHT, 2);
    expect(sim.checkpoint).toBe(1);
    respawn(sim);
    step(sim, NO_INPUT);
    expect(sim.view.switches[0].on).toBe(true);
  });
  it("never closes around him", () => {
    const sim = createSim(level);
    Object.assign(sim.view.gufi, { x: 14.2 });
    sim.machines.circuits.add("a");
    run(sim, NO_INPUT, 0.2);
    expect(solid(sim)[1]).toBe(false);
    Object.assign(sim.view.gufi, { x: 18 });
    run(sim, NO_INPUT, 0.2);
    expect(solid(sim)[1]).toBe(true);
  });
});

it("warm air lifts him, holds him up there and lets go when it stops", () => {
  const sim = createSim(flat({ fans: [{ id: "f", x: -1, y: 0, w: 2, h: 5, period: 8, onFor: 4 }] }));
  run(sim, NO_INPUT, 2);
  expect(sim.view.gufi.y).toBeGreaterThan(4);
  run(sim, NO_INPUT, 1.5);
  expect(sim.view.gufi.y).toBeGreaterThan(4);
  run(sim, NO_INPUT, 3);
  expect(sim.view.gufi.y).toBe(0);
});

describe("lifts", () => {
  it("carries him and a box, up and sideways, without shaking him off", () => {
    const sim = createSim(flat({
      lifts: [{ id: "l", x: -1, y: -0.3, w: 5, h: 0.3, toX: 5, toY: 2.7, seconds: 3, rest: 1 }],
      solids: [{ x: -50, y: -6, w: 200, h: 5.5, kind: "ground" }],
      boxes: [{ id: "b", x: 1.5, y: 0, w: 1.2, h: 1.2 }],
    }));
    let off = 0;
    for (let i = 0; i < 4.2 * 60; i++) {
      step(sim, NO_INPUT);
      if (!sim.view.gufi.grounded) off++;
    }
    expect(sim.view.gufi).toMatchObject({ dead: false });
    expect(sim.view.gufi.x).toBeCloseTo(6);
    expect(sim.view.gufi.y).toBeCloseTo(3);
    expect(sim.boxes[0].x).toBeCloseTo(7.5);
    expect(sim.boxes[0].y).toBeCloseTo(3);
    expect(off).toBe(0);
    run(sim, NO_INPUT, 4);
    expect(sim.view.gufi.y).toBeCloseTo(0);
  });
  it("with a plate, goes only while it is down", () => {
    const sim = createSim(flat({
      plates: [{ id: "p", x: 5, y: 0, w: 1.5, door: "" }],
      lifts: [{ id: "l", x: 10, y: 0, w: 2, h: 0.3, toX: 10, toY: 3, seconds: 1, plate: "p" }],
    }));
    run(sim, NO_INPUT, 2);
    expect(sim.view.lifts[0].y).toBe(0);
    Object.assign(sim.view.gufi, { x: 5.7 });
    run(sim, NO_INPUT, 2);
    expect(sim.view.lifts[0].y).toBe(3);
    Object.assign(sim.view.gufi, { x: 0 });
    run(sim, NO_INPUT, 2);
    expect(sim.view.lifts[0].y).toBe(0);
  });
  it("waits instead of crushing him", () => {
    const sim = createSim(flat({ lifts: [{ id: "l", x: -1, y: 3, w: 2, h: 0.3, toX: -1, toY: 0, seconds: 1 }] }));
    run(sim, NO_INPUT, 2);
    expect(sim.view.gufi).toMatchObject({ y: 0, dead: false });
    expect(sim.view.lifts[0].y).toBeGreaterThanOrEqual(0.9);
  });
});

it("a veil opens only while he is behind it", () => {
  const sim = createSim(flat({ veils: [{ id: "v", x: 2, y: 0, w: 2, h: 2 }] }));
  expect(sim.view.veils[0].open).toBe(false);
  while (sim.view.gufi.x < 2.5) step(sim, RIGHT);
  expect(sim.view.veils[0].open).toBe(true);
});

it("every token makes Bobby gladder", () => {
  const sim = createSim(flat({ tokens: [{ id: "a", x: 1, y: 0.5 }, { id: "b", x: 0, y: 40 }], bobby: { x: 6, y: 0 } }));
  run(sim, RIGHT, 2);
  expect(sim.view.bobby.joy).toBe(0.5);
});
