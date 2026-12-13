// Where the footer Gufi's eyes look: up at the dock and the title, reading them slowly from side to
// side, and now and then down at you (Gustavo 13/12). Kept out of the component so it can be tested;
// the still picture's CSS (gufi-still.css) plays a fixed cut of the same pattern.

/** His eyes sit this high on the face (rotation about x, rad) while he looks up (variant A). */
export const EYE_TILT = -0.75;

/**
 * Where they sit while he looks at you. Before variant A they sat at -0.5, but with the medium cut
 * (footer.css) that oval reaches past the page's bottom edge on desktop (8 px cut on a 760 px ball);
 * -0.58 is the least lift that leaves fur under it: 2.5% of the ball (19 px), on every size.
 */
export const EYE_TILT_FRONT = -0.58;

/** Farthest the eyes turn to either side (rad, about the ball's vertical axis). */
export const GAZE_YAW = 0.16;

/** One glance from a spot to the next while reading (s): calm, not a jump. */
export const GAZE_MOVE = 0.7;

/** Looking down at you, or back up (s). */
export const LOOK_SHIFT = 1.2;

export type Gaze = {
  from: number;
  to: number;
  liftFrom: number;
  liftTo: number;
  at: number;
  dur: number;
  next: number;
  dir: number;
  hops: number;
  /** Lines read since he last looked at you. */
  lines: number;
};

/**
 * Starts looking up, centred, holding a moment before the first glance; counts as one line read, so
 * the first look at you comes after one or two lines (about 10 to 20 s), while you are still there.
 */
export const newGaze = (): Gaze => ({ from: 0, to: 0, liftFrom: 0, liftTo: 0, at: -Infinity, dur: GAZE_MOVE, next: 1.5, dir: 1, hops: 0, lines: 1 });

const between = (rand: () => number, a: number, b: number) => a + (b - a) * rand();
const clamp1 = (v: number) => Math.min(1, Math.max(-1, v));
const easeInOutCubic = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

function plan(g: Gaze, now: number, rand: () => number) {
  let hold: number;
  g.liftFrom = g.liftTo;
  g.dur = GAZE_MOVE;
  if (g.liftTo === 1) {
    // looking at you: back up to the line he was reading
    g.liftTo = 0;
    g.dur = LOOK_SHIFT;
    hold = between(rand, 1.0, 1.6);
  } else if (g.hops > 0) {
    // reading along: a short hop the same way, a stop
    g.to = clamp1(g.to + g.dir * between(rand, 0.35, 0.6));
    g.hops -= 1;
    hold = between(rand, 1.0, 2.0);
  } else if (g.lines >= 2 && (g.lines >= 3 || rand() < 0.5)) {
    // after two or three lines: down at you, straight on, a long look
    g.to = 0;
    g.liftTo = 1;
    g.lines = 0;
    g.dur = LOOK_SHIFT;
    hold = between(rand, 3.5, 5.5);
  } else if (rand() < 0.25) {
    // a rest: back to the middle, a longer look
    g.to = between(rand, -0.15, 0.15);
    hold = between(rand, 2.5, 4.0);
  } else {
    // a new line: over to one side, then read across it in 2 or 3 hops
    g.dir = rand() < 0.5 ? 1 : -1;
    g.to = -g.dir * between(rand, 0.7, 1);
    g.hops = rand() < 0.5 ? 2 : 3;
    g.lines += 1;
    hold = between(rand, 1.2, 2.0);
  }
  g.at = now;
  g.next = now + g.dur + hold;
}

export type Look = {
  /** Side to side, from -1 (your left on screen) to 1 (your right): times GAZE_YAW. */
  side: number;
  /** 0 up at the dock (EYE_TILT), 1 at you (EYE_TILT_FRONT). */
  front: number;
};

/**
 * The look at time `t` (s), advancing the plan when a stop ends: calm glances of GAZE_MOVE between
 * stops of uneven length, never a steady swing, and every two or three lines a LOOK_SHIFT down to
 * you and back. Writes into `out` (a new object every frame would only feed the garbage collector).
 */
export function gazeAt(g: Gaze, t: number, rand: () => number = Math.random, out: Look = { side: 0, front: 0 }): Look {
  if (t >= g.next) {
    g.from = g.to;
    plan(g, t, rand);
  }
  const k = easeInOutCubic(Math.min(1, Math.max(0, (t - g.at) / g.dur)));
  out.side = g.from + (g.to - g.from) * k;
  out.front = g.liftFrom + (g.liftTo - g.liftFrom) * k;
  return out;
}
