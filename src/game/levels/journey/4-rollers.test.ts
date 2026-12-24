// @vitest-environment node
import { expect, it } from "vitest";
import { rollers } from "./4-rollers";
import { checkAct } from "./check-act";
import { JOURNEY } from "../journey";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("rollers");

it("the roller that comes from behind can also be jumped without stopping", () => {
  const level = join([rollers], { start: { x: 45.5, y: 0 }, bobby: { x: 1e6, y: 0 } });
  const passed = [];
  for (let gap = 0.5; gap < 3; gap += 0.1) {
    const p = new Pilot(level);
    const i = level.rollers.findIndex((r) => r.id === "roller-behind");
    try {
      p.until(() => p.sim.view.rollers[i].active && p.sim.view.gufi.x - p.sim.view.rollers[i].x < gap && p.sim.view.gufi.x > p.sim.view.rollers[i].x, () => (p.x < 58 ? { right: true } : {}), "no roller", 20);
      p.jump(p.x, p.x + 3);
      passed.push(gap);
    } catch { /* too early or too late */ }
  }
  expect(passed.length).toBeGreaterThanOrEqual(3);
});

it("has a way over the rollers too, for who climbs", () => {
  const p = new Pilot(join([rollers], { start: { x: 18.5, y: 1.2 }, bobby: { x: 1e6, y: 0 } }));
  p.stand(17.6).jump(17.3, 15.4).stand(15.4).jump(15.8, 18.8).jump(20.2, 23.8).jump(24.8, 28.4).jump(29.6, 33).jump(36, 39.6).run(42);
});

it("lets him through the second run whenever he gets there", () => {
  for (let wait = 0; wait < 4.6; wait += 0.1) {
    const p = new Pilot(join([rollers], { start: { x: 18.5, y: 1.2 }, bobby: { x: 1e6, y: 0 } }));
    p.wait(wait).clear(18.8, 27).dodge(31.4).jump(p.x, 33);
  }
});

it("in the whole journey, the last one comes out behind him when he is well into its run", () => {
  const p = new Pilot(JOURNEY, JOURNEY.checkpoints.findIndex((c) => c.id === "roller-behind"));
  const i = JOURNEY.rollers.findIndex((r) => r.id === "roller-behind");
  const { fromX } = JOURNEY.rollers[i];
  const him = () => p.sim.view.gufi.x;
  p.jump(p.x + 1.4, p.x + 5).until(() => p.sim.view.rollers[i].active, { right: true });
  expect(him() - fromX).toBeGreaterThan(9);
  expect(p.sim.view.rollers[i].x).toBeLessThan(him() - 8);
});
