// @vitest-environment node
import { describe, expect, it } from "vitest";
import { respawn } from "../../core/sim";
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
      expect(s).toBeGreaterThan(0.7);
      expect(s).toBeLessThan(1.3);
    }
  });

  it("comes once: never out of the picture nor gone from its start to the shutter", () => {
    const p = new Pilot(level);
    let began = 0, ended = 0, far = 0;
    p.watch = () => {
      const { dark: now } = p.sim.view;
      if (now && !began) began = p.x;
      if (now && ended) throw new Error("it came back");
      if (!now && began && !ended) ended = p.x;
      if (now) far = Math.max(far, p.x - now.x);
    };
    ROUTES.dark(p);
    expect(began).toBeCloseTo(9, 0);
    expect(ended).toBeGreaterThan(dark.doors![0].shutsPast!);
    expect(far).toBeLessThan(8);
  });

  it.each(level.checkpoints.slice(0, 3).map((c, i) => [c.id, i] as const))("from %s it catches who stops", (_, i) => {
    const p = new Pilot(level, i);
    expect(() => p.run(Math.max(p.x + 1.5, 9.5)).wait(4)).toThrow(/died/);
  });

  it.each([1, 2])("does not wait for who comes back halfway (%i): standing still, it gets him", (i) => {
    expect(() => new Pilot(level, i).wait(3)).toThrow(/died/);
  });

  it("nor for who comes back to right before it, once he has met it", () => {
    const p = new Pilot(level);
    p.wait(5);
    expect(p.sim.view.dark).toBeNull();
    p.run(9.5);
    respawn(p.sim);
    expect(p.x).toBe(5);
    expect(() => p.wait(3)).toThrow(/died/);
  });

  it("but leaves him the time to see it and run, all the way to the shutter", () => {
    const reacts = 0.8;
    const again = new Pilot(level);
    again.run(9.5);
    respawn(again.sim);
    ROUTES.dark(again.wait(reacts));
    expect(again.sim.view.doors[0].open).toBe(0);
    new Pilot(level, 1).wait(reacts).run(60).jump(65.2, 67).jump(68.2, 70).jump(71.6, 75.4).run(78).jump(78.95, 81.8).run(85).drift(95).run(103);
    new Pilot(level, 2).wait(reacts).jump(116.2, 119).jump(119.5, 122).jump(122.4, 125).jump(125.4, 128).jump(128.7, 132).run(145);
  });

  it("slams a steel door too tall to be jumped, and shut before the dark gets there", () => {
    const door = dark.doors![0];
    expect(door.h).toBeGreaterThan(4);
    const p = new Pilot(level);
    let began = 0, shut = 0, came = 0;
    p.watch = () => {
      const [{ open }] = p.sim.view.doors;
      if (open < 1 && !began) began = p.time;
      if (open === 0 && !shut) shut = p.time;
      if (shut && !came && !p.sim.view.dark) came = p.time;
    };
    ROUTES.dark(p);
    p.wait(2);
    expect(shut - began).toBeLessThan(0.3);
    expect(came).toBeGreaterThan(shut);
  });

  it("ends at a shutter that falls behind him, and there is no way back past it", () => {
    const p = new Pilot(level);
    ROUTES.dark(p);
    const door = dark.doors![0];
    expect(p.sim.view.doors[0].open).toBe(0);
    for (const at of [p, new Pilot(level, 3)]) {
      for (let i = 0; i < 600; i++) at.tick({ left: true, jump: i % 50 < 26 });
      expect(at.x).toBeGreaterThan(door.x + door.w);
      expect(at.sim.view.dark).toBeNull();
    }
  });

  it("keeps beating on the door while he is about, and only waits there once he has been away", () => {
    const p = new Pilot(level);
    ROUTES.dark(p);
    p.wait(10).wait(10);
    expect(p.sim.view.siege).toMatchObject({ x: dark.doors![0].x, dir: 1, over: false });
    expect(p.sim.view.siege!.lasts).toBeGreaterThan(19);
    p.sim.view.gufi.x += 14; // out of there, and back
    p.tick({});
    Object.assign(p.sim.view.gufi, { x: 142, y: 0.1, vy: 0 });
    p.wait(1);
    expect(p.sim.view.siege).toMatchObject({ x: dark.doors![0].x, over: true });
    // the same for whoever starts again on this side of it
    expect(new Pilot(level, 3).wait(0.1).sim.view.siege).toMatchObject({ x: dark.doors![0].x, over: true });
    expect(new Pilot(level, 2).wait(0.1).sim.view.siege).toBeNull();
  });
});

it("the second flight can also be run high, over the sparks", () => {
  const p = new Pilot(join([dark], { start: { x: 55, y: 0 }, bobby: { x: 1e6, y: 0 } }));
  p.jump(65.2, 67).jump(68.2, 70).jump(71.6, 75.6).jump(76.6, 80).jump(81, 84).drift(95).run(103);
});
