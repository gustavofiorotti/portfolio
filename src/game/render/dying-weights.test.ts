import { expect, it } from "vitest";
import { createSim, NO_INPUT, snapshot, step } from "../core/sim";
import { FIRST_LEVEL } from "../levels/first";
import { newPress, pressBox } from "./dying";

it("a lift that comes down on him flattens him as it goes, and lets go of him only at the floor", () => {
  const level = {
    ...FIRST_LEVEL, start: { x: 0, y: 0 }, hazards: [], boxes: [], tokens: [], checkpoints: [{ id: "s", x: 0, y: 0 }],
    solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" as const }],
    lifts: [{ id: "l", x: -1, y: 3, w: 2, h: 0.3, toX: -1, toY: -0.3, seconds: 1 }],
  };
  const sim = createSim(level);
  while (!sim.view.gufi.dead) step(sim, NO_INPUT);
  const p = newPress(0);
  pressBox(p, snapshot(sim), level, 1 / 60);
  expect(p.low).toBeGreaterThan(0.7);
  for (let i = 0; i < 30; i++) {
    step(sim, NO_INPUT);
    pressBox(p, snapshot(sim), level, 1 / 60);
  }
  expect(p.low).toBeLessThan(0.1);
  for (let i = 0; i < 40; i++) pressBox(p, snapshot(sim), level, 1 / 60);
  expect(p.free).toBeGreaterThan(0);
});

it.each([0, 0.2])("the lift he stands on is no weight over him, also if it goes up (%d m)", (up) => {
  const level = { ...FIRST_LEVEL, start: { x: 0, y: 0 }, boxes: [{ id: "b", x: -0.6, y: 3, w: 1.2, h: 1.2 }], doors: [], lifts: [{ id: "l", x: -2, y: -0.3, w: 4, h: 0.3, toX: -2, toY: 5, seconds: 2 }] };
  const view = snapshot(createSim(level));
  const p = newPress(0);
  // the box has just reached his head
  view.boxes[0].y = 0.9;
  pressBox(p, view, level, 1 / 60);
  view.lifts[0].y += up;
  pressBox(p, view, level, 1 / 60);
  expect(p.low).toBeCloseTo(0.9);
  view.boxes[0].y = 0;
  pressBox(p, view, level, 1 / 60);
  expect(p.low).toBeLessThan(0.1);
});
