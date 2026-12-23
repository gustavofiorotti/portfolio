import { expect, it, vi } from "vitest";
import { STEP } from "../../core/tuning";
import { ACTS } from "./acts";
import { Pilot } from "./pilot";
import { ROUTES, SECRETS } from "./routes";
import { join } from "./stretch";

/**
 * The tests of one stretch, on a level made of it alone: each act has its own test file, so they
 * run side by side, and a step of the simulation does not pay for the rest of the way.
 */
export function checkAct(id: string) {
  // seconds when the machine is free; room for when it is not
  vi.setConfig({ testTimeout: 60_000 });
  const act = ACTS.find((a) => a.section.id === id)!;
  const from = act.checkpoints![0];
  const level = join([act], { start: { x: from.x, y: from.y }, bobby: { x: 1e6, y: 0 } });

  const played = () => {
    const p = new Pilot(level);
    ROUTES[id](p);
    return p;
  };

  it("can be played, and gives no token to who only follows the way", () => {
    expect(played().sim.view.tokens.filter((t) => t.taken)).toEqual([]);
  });

  it("forgives every jump pressed a little late", () => {
    const total = played().jumps;
    const tight: string[] = [];
    for (let at = 0; at < total; at++) {
      const p = new Pilot(level);
      p.slip = { at, seconds: 2 * STEP };
      try {
        ROUTES[id](p);
      } catch (e) {
        tight.push(`#${at + 1}: ${(e as Error).message}`);
      }
    }
    expect(tight).toEqual([]);
  });

  it("has every checkpoint on safe ground", () => {
    level.checkpoints.forEach((c, i) => {
      const p = new Pilot(level, i).wait(6);
      expect([p.x, p.y], c.id).toEqual([c.x, c.y]);
    });
  });

  for (const t of act.tokens ?? []) {
    it(`token ${t.id} is there for who looks, and he gets back`, () => {
      const p = new Pilot(level, level.checkpoints.findIndex((c) => c.id === SECRETS[t.id].from));
      SECRETS[t.id].play(p);
      p.has(t.id);
    });
  }
}
