import type { GameView, LevelData } from "../core/types";
import { near, sideOf } from "./loops";
import * as music from "./music";
import { clamp, hz, spot, vary, type Stage } from "./synth";
import * as voices from "./voices";

/** A hidden token is heard from a little beyond the edge of the screen: a hint for who listens, not an arrow. */
const callReach = (size: number) => 5 + size * 10;
/** It calls a few times and gives up, until he comes this much closer (meters). */
const CALLS = 3;
const CLOSER = 2.5;
/** Meters. */
const SIGH_REACH = 22;

/** Small things said in the calm: a hidden token, Bobby far away, Gufi to himself. */
export function createAsides(s: Stage, level: LevelData) {
  let nextCall = 0;
  let nextSigh = 0;
  let stillSince = s.ctx.currentTime;
  let humAfter = 14;
  const called = new Map<string, { times: number; from: number }>();

  const callToken = (view: GameView, now: number, size: number) => {
    if (now < nextCall) return;
    const { x, y } = view.gufi;
    const reach = callReach(size);
    let best = reach, dx = 0, id = "";
    level.tokens.forEach((t, i) => {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d > reach * 1.4) called.delete(t.id);
      if (!view.tokens[i]?.taken && d < best) [best, dx, id] = [d, t.x - x, t.id];
    });
    if (!id) return;
    let so = called.get(id);
    if (!so || best < so.from - CLOSER) called.set(id, (so = { times: 0, from: best }));
    if (so.times++ >= CALLS) return;
    const close = 1 - best / reach;
    const out = spot(s, { pan: clamp(dx / 5, -0.85, 0.85), gain: 0.3 + close * 0.7, room: 0.9 - close * 0.4 });
    music.call(s, out, now + 0.02, view.tokens.filter((t) => t.taken).length);
    nextCall = now + vary(3.2, 5.2) - close * 1.2;
  };

  /** Bobby is heard before he is seen: small sad sighs from the end of the way. */
  const lonelyBobby = (view: GameView, now: number) => {
    const dx = level.bobby.x - view.gufi.x;
    if (now < nextSigh || view.bobby.mood !== "sad" || Math.abs(dx) > SIGH_REACH) return;
    voices.sigh(s, spot(s, { pan: sideOf(dx), gain: 0.35 + 0.65 * near(dx, SIGH_REACH), room: 0.7 }), now + 0.02);
    nextSigh = now + vary(5, 9);
  };

  const idleGufi = (view: GameView, now: number) => {
    const g = view.gufi;
    if (!g.grounded || Math.abs(g.vx) > 0.1) {
      stillSince = now;
      humAfter = vary(12, 20);
    }
    if (now - stillSince < humAfter) return;
    const from = Math.floor(vary(0, 13));
    voices.hum(s, spot(s, { gain: 0.7, room: 0.3 }), now + 0.02, music.TUNE.slice(from, from + 3).map((n) => hz(n - 12)));
    stillSince = now;
    humAfter = vary(22, 45);
  };

  return (view: GameView, now: number, size: number) => {
    callToken(view, now, size);
    lonelyBobby(view, now);
    idleGufi(view, now);
  };
}
