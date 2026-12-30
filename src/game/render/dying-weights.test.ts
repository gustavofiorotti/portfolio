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
