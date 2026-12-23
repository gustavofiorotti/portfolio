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
