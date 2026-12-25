import type { GameView, LevelData } from "../core/types";

/** What has Gufi's eyes. `dread`: he looks back at it even while he runs from it. */
export type Interest = { x: number; y: number; dread: boolean };

/** Middle of his body over his feet. */
const EYES = 0.5;
/** The dark this near behind him makes him look back: before that he only runs. */
const CLOSE = 5;

/** On the run: a quick look over the shoulder, never at an even beat. */
function glances(time: number): boolean {
  const beat = Math.floor(time / 1.7);
  const luck = Math.abs(Math.sin(beat * 12.9898) * 43758.5453) % 1;
  const since = time / 1.7 - beat - luck * 0.5;
  return luck > 0.25 && since > 0 && since < 0.2 + luck * 0.12;
}

/**
 * What is worth looking at from where he is, the most pressing first: the dark that is after him,
 * what rolls towards him, the platform he waits for, a door on the move, the current he has to
 * time, what he can press, Bobby, a token. Nothing: he looks where he goes.
 */
export function interestOf(level: LevelData, view: GameView): Interest | null {
  const { x, y } = view.gufi;
  const within = (ax: number, ay: number, w: number, h: number) => Math.abs(ax - x) < w && Math.abs(ay - y) < h;
  const calm = (ax: number, ay: number): Interest => ({ x: ax, y: ay, dread: false });

  if (view.dark && Math.abs(view.dark.x - x) < CLOSE) return { x: view.dark.x - view.dark.dir * 1.5, y: y + 1.6, dread: true };

  // the door it is beating on
  const { siege } = view;
  if (siege && !siege.over && Math.abs(siege.x - x) < CLOSE) return { x: siege.x, y: y + 1.6, dread: true };

  const roller = view.rollers.find((r) => r.active && within(r.x, r.y, 9, 4));
  if (roller) return calm(roller.x, roller.y);

  let best: Interest | null = null;
  let far = Infinity;
  const nearest = (ax: number, ay: number) => {
    const d = Math.hypot(ax - x, ay - y);
    if (d < far) [best, far] = [calm(ax, ay), d];
  };
  level.lifts.forEach((l, i) => {
    const at = view.lifts[i];
    if (!at) return;
    const onIt = x > at.x - 0.3 && x < at.x + l.w + 0.3 && Math.abs(y - at.y - l.h) < 0.25;
    // on board: up or down to where it takes him, once it moves off
    if (onIt) {
      const ends = [l.y, l.toY];
      const to = Math.abs(at.y - ends[0]) < 0.05 ? ends[1] : Math.abs(at.y - ends[1]) < 0.05 ? null : ends[1];
      if (to !== null && Math.abs(to - at.y) > 1) nearest(at.x + l.w / 2 + 1.2, to + 1);
    } else if (within(at.x + l.w / 2, at.y, 7, 14)) nearest(at.x + l.w / 2, at.y + l.h + EYES);
  });
  if (best) return best;

  level.doors.forEach((d, i) => {
    const open = view.doors[i]?.open ?? 0;
    if (open > 0.02 && open < 0.98 && within(d.x, d.y, 9, 5)) nearest(d.x, d.y + d.h * open + 0.4);
  });
  if (best) return best;

  level.hazards.forEach((h) => {
    if (h.kind === "sparks" && h.period !== undefined && within(h.x + h.w / 2, h.y, 4.5, 3)) nearest(h.x + h.w / 2, h.y + Math.min(h.h, 2.4) / 2);
  });
  if (best) return best;

  // what can be pressed, while it is still up to him
  level.switches.forEach((w) => { if (within(w.x + w.w / 2, w.y, 4, 3.2)) nearest(w.x + w.w / 2, w.y + w.h / 2); });
  level.plates.forEach((p, i) => { if (!view.plates[i]?.down && within(p.x + p.w / 2, p.y, 4, 1.5)) nearest(p.x + p.w / 2, p.y + 0.1); });
  if (best) return best;

  if (within(level.bobby.x, level.bobby.y, 11, 4)) return calm(level.bobby.x, level.bobby.y + 0.8);
  level.tokens.forEach((t, i) => {
    if (!view.tokens[i]?.taken && within(t.x, t.y, 4.5, 3)) nearest(t.x, t.y);
  });
  return best;
}

export type Gaze = {
  /** Which way his body turns while he stands, radians; null: as he was. */
  turn: number | null;
  /** The eyes on top of that: sideways and up (radians, up is negative). */
  side: number;
  up: number;
};

/** `yaw`: how his body is turned now. `idle`: he has been standing for a moment. */
export function gazeAt(at: Interest | null, view: GameView, yaw: number, idle: boolean): Gaze {
  if (!at) return { turn: null, side: 0, up: 0 };
  const { gufi: g, time } = view;
  const dx = at.x - g.x;
  const dy = at.y - g.y - EYES;
  const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));
  // never past three quarters: we have to see his eyes to know he looks
  const towards = clamp(Math.atan2(dx, 2.4), 0.95);
  // running from it, a glance over the shoulder every now and then
  const glance = at.dread && glances(time);
  // with nothing but his way ahead, eyes only leave it for what is in front of him
  const seen = idle || glance || dx * g.facing > 0;
  if (!seen) return { turn: null, side: 0, up: 0 };
  return {
    turn: idle ? towards : glance ? Math.sign(dx) * 0.3 : null,
    side: clamp(towards - yaw, 0.3),
    up: clamp(-Math.atan2(dy, Math.hypot(dx, 2.4)), 0.36),
  };
}

/** How long he stands before he starts to look for a way, and how long one round of it takes. */
const LOST = 4;
const ROUND = 7.5;

/** Left standing with nothing to see: over one shoulder, over the other, up, and a rest. Null: not now. */
export function searching(stillFor: number): Gaze | null {
  if (stillFor < LOST) return null;
  const t = (stillFor - LOST) % ROUND;
  if (t < 1.3) return { turn: -0.6, side: -0.2, up: 0.02 };
  if (t < 1.7) return { turn: 0, side: 0, up: 0 };
  if (t < 3.1) return { turn: 0.6, side: 0.2, up: -0.04 };
  if (t < 4.3) return { turn: 0.25, side: 0, up: -0.34 };
  return null;
}
