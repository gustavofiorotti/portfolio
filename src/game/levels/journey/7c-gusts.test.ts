// @vitest-environment node
import { expect, it } from "vitest";
import { NO_INPUT, step } from "../../core/sim";
import { gusts } from "./7c-gusts";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("gusts");

const START = { start: { x: 2, y: 0 }, bobby: { x: 1e6, y: 0 } };
const at = (checkpoint: string) => {
  const level = join([gusts], START, 8);
  return Object.assign(new Pilot(level, level.checkpoints.findIndex((c) => c.id === checkpoint)), { base: 8 });
};
const box = (p: Pilot) => p.at("box-gust");

it("shuts the door on who takes his time, and lets him try again", () => {
  const p = at("gusts").run(7.8).stand(7.8).run(9).wait(4);
  for (let i = 0; i < 240; i++) p.tick({ right: true });
  expect(p.x).toBeLessThan(15.6);
  p.stand(7.6).run(17);
});

/** From the floor over the shaft down to the low step, behind the box. */
const behind = (p: Pilot) => {
  p.run(40.9).until(() => p.sim.view.gufi.grounded);
  return p.stand(41.2).jump(41.4, 42.8, 0.05);
};
const backUp = (p: Pilot) => p.run(44.9).jump(44.7, 43.4).jump(42.7, 41).stand(40.9).jump(41.2, 44);

it("the box can always be brought back under the shaft, from wherever it was left", () => {
  const p = behind(at("gust-box"));
  // round it, and pushed the wrong way for as long as it goes
  p.run(44.9).jump(45.3, 47.9).stand(48.4);
  for (let i = 0; i < 400; i++) step(p.sim, { ...NO_INPUT, left: true });
  expect(box(p).x).toBeGreaterThan(44.1);
  p.climb(44.7).run(43.4).until(() => p.sim.view.gufi.grounded).push("box-gust", 50.38);
});

it("a box let go of too soon falls down the shaft, to be sent up again", () => {
  const p = backUp(behind(at("gust-box")).push("box-gust", 50.38));
  p.run(46.2).run(47.5).until(() => box(p).y > 3.1).wait(7);
  expect(box(p).y).toBe(0);
  p.stand(46).until(() => box(p).y > 3.19);
});
