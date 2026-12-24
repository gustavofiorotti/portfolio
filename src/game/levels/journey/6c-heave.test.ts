// @vitest-environment node
import { expect, it } from "vitest";
import { NO_INPUT, step } from "../../core/sim";
import { heave } from "./6c-heave";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("heave");

it("a box let go of too soon falls down the shaft, to be sent up again", () => {
  const p = new Pilot(join([heave], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  const box = () => p.at("box-gust");
  p.jump(3.7, 5.2).jump(5.5, 6.9).stand(7.2).jump(7.4, 8.8, 0.05).push("box-gust", 16.38);
  p.run(10.9).jump(10.7, 9.4).jump(8.7, 7).stand(6.9).jump(7.2, 10);
  p.run(12.2).run(13.5).until(() => box().y > 3.1).wait(7);
  expect(box().y).toBe(0);
  p.stand(12).until(() => box().y > 3.19);
});

it("the box can always be brought back under the shaft, from wherever it was left", () => {
  const p = new Pilot(join([heave], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  p.jump(3.7, 5.2).jump(5.5, 6.9).stand(7.2).jump(7.4, 8.8, 0.05);
  // round it, and pushed the wrong way for as long as it goes
  p.run(10.9).jump(11.3, 13.9).stand(14.4);
  for (let i = 0; i < 400; i++) step(p.sim, { ...NO_INPUT, left: true });
  expect(p.at("box-gust").x).toBeGreaterThan(10.1);
  p.climb(10.7).run(9.4).until(() => p.sim.view.gufi.grounded).push("box-gust", 16.38);
});

it.each([15.5, 15.75, 15.95, 16.05, 16.2, 16.38])("the box left at %s is never caught halfway up, under the edge of the floor above", (left) => {
  const p = new Pilot(join([heave], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  const box = () => p.at("box-gust");
  p.jump(3.7, 5.2).jump(5.5, 6.9).stand(7.2).jump(7.4, 8.8, 0.05).push("box-gust", left);
  p.run(10.9).jump(10.7, 9.4).jump(8.7, 7).stand(6.9).jump(7.2, 10).run(12.2).run(13.5);
  p.wait(3);
  // all of it in the wind: up; any of it under the floor: it stays where he can still push it
  if (box().x >= 16) expect(box().y).toBeGreaterThan(3.1);
  else expect(box().y).toBe(0);
});
