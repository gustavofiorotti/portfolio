// @vitest-environment node
import { expect, it } from "vitest";
import { narrow } from "./3-narrow";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("narrow");

it("under the two cards, back in their places over him, one jump is enough to get out", () => {
  const p = new Pilot(join([narrow], { start: { x: 1.5, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  p.jump(4.6, 6).run(7).until(() => p.y < -1.1).stand(7.4).wait(4);
  expect(p.sim.view.crumbles.slice(0, 2).every((c) => !c.broken)).toBe(true);
  p.bump();
  expect(p.sim.view.crumbles.slice(0, 2).some((c) => c.broken)).toBe(true);
  p.run(9.5).climb(11);
  expect(p.y).toBe(0);
});
