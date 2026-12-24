// @vitest-environment node
import { expect, it } from "vitest";
import { timer } from "./3b-timer";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("timer");

it("shuts the door on who takes his time, and lets him try again", () => {
  const p = new Pilot(join([timer], { start: { x: 2, y: 0 }, bobby: { x: 1e6, y: 0 } })).run(7.8).stand(7.8).run(9).wait(4);
  for (let i = 0; i < 240; i++) p.tick({ right: true });
  expect(p.x).toBeLessThan(15.6);
  p.stand(7.6).run(17);
});
