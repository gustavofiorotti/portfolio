// @vitest-environment node
import { expect, it } from "vitest";
import { NO_INPUT, step } from "../../core/sim";
import { hoist } from "./7b-hoist";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("hoist");

const START = { start: { x: 2, y: 0 }, bobby: { x: 1e6, y: 0 } };
/** The height the act really has: how far he can fall depends on it. */
const BASE = 8;
const alone = (boxes = hoist.boxes) => Object.assign(new Pilot(join([{ ...hoist, boxes }], START, BASE)), { base: BASE });

it("cannot be passed without the box", () => {
  const p = alone([]);
  let far = 0;
  for (let i = 0; i < 40 * 60; i++) {
    step(p.sim, { ...NO_INPUT, right: true, jump: i % (41 + (Math.floor(i / 300) % 7) * 3) < 26 });
    far = Math.max(far, p.x);
  }
  expect(far).toBeLessThan(30);
});

/** The bridge is there and the box is still on the upper floor. */
const bridged = () =>
  alone().push("box-hoist", 10.4).lift("lift-hoist").push("box-hoist", 14.7);

const up = (p: Pilot) => p.until(() => p.at("lift-hoist").y > 4.69).push("box-hoist", 19.3).climb(20).stand(20.4).bump();

it("who comes down without the box can go back up for it", () => {
  const p = up(bridged());
  p.run(33.2).until(() => p.y === 0).stand(34.8).wind("fan-hoist").until(() => p.y > 6.5).drift(31.6);
  expect(p.y).toBe(5);
  p.jump(21.2, 18.5).stand(18.2).push("box-hoist", 32.63);
});

it("the wind that brings him back is no way over the last wall", () => {
  const p = up(bridged());
  p.run(33.2).until(() => p.y === 0);
  for (let lean = 0.2; lean < 2.6; lean += 0.3) {
    p.stand(34.8).wind("fan-hoist").wait(lean);
    for (let i = 0; i < 180; i++) p.tick({ right: true, jump: i < 30 });
    expect(p.x).toBeLessThan(41.6);
  }
});
