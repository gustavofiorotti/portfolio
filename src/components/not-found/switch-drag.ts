/**
 * Dragging the wall switch's rocker (useSwitchDrag.ts). The rocker tilts between two rest angles
 * (switch.css): DOWN, its bottom half raised, is the dark room; UP, the top half raised, is the
 * light. Dragging moves it 1:1 with the pointer and past either end it gives a little, like rubber.
 * A light pull is enough: released a third of the way up, or pulled up briskly, it turns the light
 * on; pushed most of the way it turns on at once, before letting go. Pulling down turns it off the
 * same way, and without letting go it goes on and off as often as wanted. Anything else springs back.
 * How far is counted in pointer travel from the press, or from where the pointer turned back, so the
 * click slop is not lost and going far past an end is not made up for on the way back.
 */

/** Rest angles of the rocker (deg, rotateX): dark (bottom raised) and lit (top raised). */
export const DOWN = 20;
export const UP = -20;
/** Pointer travel (px) for the whole sweep from DOWN to UP. */
export const TRAVEL = 40;
/** Movement (px) under which a press is still a click. */
export const SLOP = 6;
/** How far (0–1 of the sweep) a release must be to flip the switch. */
export const FLIP_AT = 0.35;
/** This far it flips during the drag, without waiting for the release. */
export const FLIP_NOW = 0.7;
/** A pull this fast (px/ms) flips it from shorter… */
export const FLICK = 0.25;
/** …but only past this much of the sweep, so a twitch is not a flick. */
const FLICK_MIN = 0.15;
/** Most it gives past either end (deg). */
export const GIVE = 8;
/** Pointer travel (px) past an end that still counts; beyond it the rocker is gripped again. */
const PAST = 14;

const DEG_PER_PX = (DOWN - UP) / TRAVEL;

/** Past a limit the rocker gives less and less (rubber band), never more than GIVE. */
function rubber(over: number) {
  return GIVE * (1 - 1 / (over / GIVE / 2 + 1));
}

/** The rocker's angle for a drag of `dy` px (negative = up) started at angle `from`. */
export function dragAngle(from: number, dy: number) {
  const raw = from + dy * DEG_PER_PX;
  if (raw > DOWN) return DOWN + rubber(raw - DOWN);
  if (raw < UP) return UP - rubber(UP - raw);
  return raw;
}

/**
 * Where the pointer grips the rocker (`y0`, where its angle was `from`), moved along when the pointer
 * goes far past an end, so the rocker follows again soon after the pointer turns back.
 */
export function regrip(from: number, y0: number, y: number) {
  const past = PAST * DEG_PER_PX;
  const raw = Math.min(DOWN + past, Math.max(UP - past, from + (y - y0) * DEG_PER_PX));
  return y - (raw - from) / DEG_PER_PX;
}

/**
 * How much of the sweep (0–1) the pointer has pulled towards the other state: up from the dark, down
 * from the light (`dy` px, negative = up). Counted in pointer travel, not from the rocker's angle: a
 * mouse press tilts it a little already (switch.css :active), and the same pull must flip it with a
 * mouse and with a finger.
 */
export function swept(dy: number, lit = false) {
  return Math.max(0, lit ? dy : -dy) / TRAVEL;
}

/**
 * Whether a release flips the switch: on from the dark, off from the light. `vy` is the pointer's
 * velocity at release, px/ms, negative = up.
 */
export function shouldFlip({ lit, swept: p, vy }: { lit: boolean; swept: number; vy: number }) {
  return p >= FLIP_AT || ((lit ? vy : -vy) >= FLICK && p >= FLICK_MIN);
}

/** The rotateX angle (deg) of a computed transform (`matrix3d(...)`, `none`), for a grab mid-spring. */
export function angleOf(transform: string, fallback: number) {
  const m = /^matrix3d\(([^)]+)\)$/.exec(transform.trim());
  if (!m) return fallback;
  const v = m[1].split(",").map(Number);
  // rotateX(a): column 2 is (0, cos a, sin a, 0)
  const a = (Math.atan2(v[6], v[5]) * 180) / Math.PI;
  return Number.isFinite(a) ? a : fallback;
}

/** Pointer samples of the last moments, for the release velocity. */
export type Sample = { y: number; t: number };
const WINDOW_MS = 80;

/** Velocity (px/ms) over the samples of the last WINDOW_MS; 0 with too few. */
export function velocity(samples: Sample[]) {
  const last = samples[samples.length - 1];
  if (!last) return 0;
  const first = samples.find((s) => last.t - s.t <= WINDOW_MS) ?? last;
  const dt = last.t - first.t;
  return dt > 0 ? (last.y - first.y) / dt : 0;
}
