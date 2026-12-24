// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dark } from "./8-dark";
import { checkAct } from "./check-act";
import { Pilot } from "./pilot";
import { ROUTES } from "./routes";
import { join } from "./stretch";

checkAct("dark");

describe("the dark behind him", () => {
  const level = join([dark], { start: { x: 5, y: 0 }, bobby: { x: 1e6, y: 0 } });

  /** Seconds the dark is behind him at its closest, for each chase, when he makes no mistake. */
  const closest = () => {
    const p = new Pilot(level);
    const least = dark.chases!.map(() => Infinity);
    p.watch = () => {
      const { chase } = p.sim.machines;
      if (chase) least[chase.index] = Math.min(least[chase.index], (p.x - chase.x) / dark.chases![chase.index].speed);
    };
    ROUTES.dark(p);
    return least;
  };

  it("is close enough to feel and far enough to forgive a stumble", () => {
    for (const s of closest()) {
      expect(s).toBeGreaterThan(1);
      expect(s).toBeLessThan(2.4);
    }
  });

  it.each(dark.chases!.map((c, i) => [c.id, i] as const))("%s catches who stops", (_, i) => {
    const p = new Pilot(level, i);
    expect(() => p.run(dark.chases![i].triggerX + 0.5).wait(4)).toThrow(/died/);
  });
});

it("the second flight can also be run high, over the sparks", () => {
  const p = new Pilot(join([dark], { start: { x: 55, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  p.run(60).jump(65.2, 67).jump(68.2, 70).jump(71.6, 75.6).jump(76.6, 80).jump(81, 84).drift(95).run(103);
});
