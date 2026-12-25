// @vitest-environment node
import { expect, it } from "vitest";
import { join } from "./stretch";
import { sign } from "./6-sign";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";

checkAct("sign");

const pilot = () => new Pilot(join([sign], { start: { x: 3, y: 0 }, bobby: { x: 1e6, y: 0 } }));

it("does not let him out while the 0 is not back in its place", () => {
  const p = pilot().jump(9.8, 12).jump(16.4, 18.2).jump(19.2, 20.6).run(22).jump(22.9, 24.2);
  expect(() => p.run(29.5)).toThrow();
});

it("the 0, pushed the wrong way as far as it goes, can still be brought back", () => {
  const p = pilot().jump(9.8, 12).jump(16.4, 18.2).push("box-zero", 22.23).jump(20.9, 22.8).stand(24.2);
  p.jump(p.x, 23.6, 0.1).push("box-zero", 11.22);
});

