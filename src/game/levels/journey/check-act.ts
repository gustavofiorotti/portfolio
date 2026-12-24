import { expect, it, vi } from "vitest";
import { STEP } from "../../core/tuning";
import { ACTS } from "./acts";
import { Pilot } from "./pilot";
import { ROUTES, SECRETS } from "./routes";
import { join, originsOf } from "./stretch";
import { follow, newRig } from "../../render/camera";

/** Acts already drawn wide, with their tokens out of sight. */
const WIDE = ["under-page", "card-depot", "narrow", "fuse-room", "circuits", "well"];

type Frame = { x: number; y: number; w: number; h: number };
/** With room for the size of a token, on the screen of a computer. */
const ASPECT = 16 / 9;
const shows = (f: Frame, x: number, y: number) => Math.abs(x - f.x) < f.w / 2 + 0.4 && Math.abs(y - f.y) < f.h / 2 + 0.4;

/**
 * The tests of one stretch, on a level made of it alone: each act has its own test file, so they
 * run side by side, and a step of the simulation does not pay for the rest of the way.
 */
export function checkAct(id: string) {
  // seconds when the machine is free; room for when it is not
  vi.setConfig({ testTimeout: 60_000 });
  const act = ACTS.find((a) => a.section.id === id)!;
  const from = act.checkpoints![0];
  // at its own height: how far he can fall depends on it
  const base = originsOf(ACTS)[ACTS.indexOf(act)].y;
  const level = join([act], { start: { x: from.x, y: from.y }, bobby: { x: 1e6, y: 0 } }, base);

  const origin = originsOf([act], base)[0];
  const pilot = (checkpoint = 0) => Object.assign(new Pilot(level, checkpoint), { origin: origin.x, base: origin.y });

  const played = () => {
    const p = pilot();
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
      const p = pilot();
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
      const p = pilot(level.checkpoints.findIndex((c) => c.id === SECRETS[t.id].from));
      SECRETS[t.id].play(p);
      p.has(t.id);
    });
  }

  if (!WIDE.includes(id) || !act.tokens?.length) return;

  it("shows no token to who only follows the way, nor the end of the way to it", () => {
    const frames: Frame[] = [];
    const rig = newRig();
    const p = pilot();
    let n = 0;
    p.watch = () => {
      follow(rig, p.sim.view.gufi, level, ASPECT, 1, STEP, false);
      if (n++ % 6 === 0) frames.push({ x: rig.x, y: rig.y + rig.offset, w: rig.height * ASPECT, h: rig.height });
    };
    ROUTES[id](p);
    for (const [i, t] of level.tokens.entries()) {
      expect(frames.filter((f) => shows(f, t.x, t.y)).length, `frames that show ${t.id}`).toBe(0);
      const secret = pilot(level.checkpoints.findIndex((c) => c.id === SECRETS[t.id].from));
      const path: { x: number; y: number }[] = [];
      secret.watch = () => {
        const { gufi, tokens } = secret.sim.view;
        if (!tokens[i].taken) path.push({ x: gufi.x, y: gufi.y });
      };
      SECRETS[t.id].play(secret);
      // his last second before the token, wherever he is seen from
      for (const at of path.slice(-60)) expect(frames.some((f) => shows(f, at.x, at.y)), `the way to ${t.id} at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}`).toBe(false);
    }
  });
}
