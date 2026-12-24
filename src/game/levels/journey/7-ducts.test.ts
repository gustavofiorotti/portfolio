// @vitest-environment node
import { expect, it } from "vitest";
import { ducts } from "./7-ducts";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("ducts");

it("the lift he sends waits long enough for who hesitates half a second, and can be called back", () => {
  const p = new Pilot(join([ducts], { start: { x: 59.4, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  p.push("box-lift", 66.4).wait(0.5).jump(p.x, 67).jump(70, 73).until(() => p.y > 4.19);

  const late = new Pilot(p.level);
  late.push("box-lift", 66.4).wait(8);
  // too late: push the box off the plate from the other side, and the lift is back
  late.jump(late.x, 67).run(68.4).push("box-lift", 64).wait(8);
  expect(late.sim.view.lifts[1].y).toBeCloseTo(-0.3);
  late.jump(late.x, 64).run(62.4).push("box-lift", 66.4).jump(late.x, 67).jump(70, 73).until(() => late.y > 4.19);
});

it("the hole that breathes is as fair with its glass gone: half of the jumps make it at any moment, and it gives back who falls in", () => {
  let over = 0, tries = 0;
  for (let waits = 0; waits < 5.6; waits += 0.4) {
    const p = new Pilot(join([ducts], { start: { x: 83.6, y: 0 }, bobby: { x: 1e6, y: 0 } }, 8));
    p.base = 8;
    p.sim.machines.shattered.add(0);
    p.wait(waits + 0.01);
    const from = p.time;
    let low = 0, held = 0;
    // whoever holds right and jumps at the edge, whatever the wind is doing; Pilot throws if he dies
    while (p.x < 91.2 || p.y < -0.1) {
      p.tick({ right: true, jump: p.x > 85.7 && p.y > -0.5 && held++ < 30 });
      low = Math.min(low, p.y);
      expect(p.time - from, `after ${waits.toFixed(1)}s`).toBeLessThan(8);
    }
    tries++;
    if (low > -0.5) over++;
  }
  expect(over / tries).toBeGreaterThan(0.4);
});
