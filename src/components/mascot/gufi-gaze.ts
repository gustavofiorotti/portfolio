// Where the footer Gufi's eyes look: up at the dock and the title, reading them from side to side.
// Kept out of the component so it can be tested; the still picture's CSS (gufi-still.css) plays a fixed
// cut of the same pattern.

/** His eyes sit this high on the face (rotation about x, rad): higher reads as looking up (variant A). */
export const EYE_TILT = -0.75;

/** Farthest the eyes turn to either side (rad, about the ball's vertical axis). */
export const GAZE_YAW = 0.16;

/** One glance from a spot to the next (s): quick, like an eye jumping between words. */
export const GAZE_MOVE = 0.22;

export type Gaze = { from: number; to: number; at: number; next: number; dir: number; hops: number };

/** Starts centred, holding a moment before the first glance. */
export const newGaze = (): Gaze => ({ from: 0, to: 0, at: -Infinity, next: 1.2, dir: 1, hops: 0 });

const between = (rand: () => number, a: number, b: number) => a + (b - a) * rand();
const clamp1 = (v: number) => Math.min(1, Math.max(-1, v));
const easeInOutQuart = (u: number) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2);

function plan(g: Gaze, now: number, rand: () => number) {
  let hold: number;
  if (g.hops > 0) {
    // reading along: a short hop the same way, a short stop
    g.to = clamp1(g.to + g.dir * between(rand, 0.35, 0.6));
    g.hops -= 1;
    hold = between(rand, 0.35, 1.0);
  } else if (rand() < 0.25) {
    // a rest: back to the middle, a longer look
    g.to = between(rand, -0.15, 0.15);
    hold = between(rand, 1.6, 3.0);
  } else {
    // a new line: jump to one side, then read across it in 2 or 3 hops
    g.dir = rand() < 0.5 ? 1 : -1;
    g.to = -g.dir * between(rand, 0.7, 1);
    g.hops = rand() < 0.5 ? 2 : 3;
    hold = between(rand, 0.5, 1.3);
  }
  g.at = now;
  g.next = now + GAZE_MOVE + hold;
}

/**
 * The gaze at time `t` (s), from -1 (your left on screen) to 1 (your right), advancing the plan
 * when a stop ends: glances of GAZE_MOVE between stops of uneven length, never a steady swing.
 */
export function gazeAt(g: Gaze, t: number, rand: () => number = Math.random): number {
  if (t >= g.next) {
    g.from = g.to;
    plan(g, t, rand);
  }
  const u = (t - g.at) / GAZE_MOVE;
  if (u >= 1) return g.to;
  if (u <= 0) return g.from;
  return g.from + (g.to - g.from) * easeInOutQuart(u);
}
