// @vitest-environment node
import { expect, it } from "vitest";
import { descent } from "./6b-descent";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { join } from "./stretch";

checkAct("descent");

it("nobody gets to the box over the glass, however he jumps: only from below, by the wind", () => {
  for (let from = 24.4; from < 25.9; from += 0.1) for (const hold of [0.05, 0.2, 0.5]) for (const mash of [3, 5, 9]) {
    const p = new Pilot(join([descent], { start: { x: 41, y: -4.5 }, bobby: { x: 1e6, y: 0 } }, 17));
    p.base = 17;
    p.jump(28.4, 25.3);
    p.run(Math.min(from, p.x - 0.01));
    for (let i = 0; i < 240 && p.y > -8.9; i++) p.tick({ left: true, jump: i < hold * 60 || (i > 20 && i % mash < 2) });
    expect(p.y, `from ${from.toFixed(1)}, ${hold}, ${mash}`).toBeLessThan(-8.8);
  }
});
