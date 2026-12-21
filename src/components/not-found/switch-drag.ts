/**
 * Dragging the wall switch's rocker (useSwitchDrag.ts). The rocker tilts between two rest angles
 * (switch.css): DOWN, its bottom half raised, is the dark room; UP, the top half raised, is the
 * light. Dragging moves it 1:1 with the pointer and past either end it gives a little, like rubber.
 * A light pull is enough: released a third of the way up, or pulled up briskly, it turns the light
 * on; pushed most of the way it turns on at once, before letting go. Anything else springs back.
 * How far is counted in pointer travel from the press, so the click slop is not lost.
 */

/** Rest angles of the rocker (deg, rotateX): dark (bottom raised) and lit (top raised). */
export const DOWN = 20;
export const UP = -20;
/** Pointer travel (px) for the whole sweep from DOWN to UP. */
export const TRAVEL = 40;
/** Movement (px) under which a press is still a click. */
export const SLOP = 6;
/** How far up (0–1 of the sweep) a release must be to turn the light on. */
export const FLIP_AT = 0.35;
/** This far up it turns on during the drag, without waiting for the release. */
export const FLIP_NOW = 0.7;
/** An upward pull this fast (px/ms) turns it on from shorter… */
export const FLICK = 0.25;
/** …but only past this much of the sweep, so a twitch is not a flick. */
export const FLICK_MIN = 0.15;
/** Most it gives past either end (deg). */
export const GIVE = 8;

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
 * How much of the sweep (0–1, up) the pointer has pulled since it pressed (`dy` px from the press,
 * negative = up). Counted in pointer travel, not from the rocker's angle: a mouse press tilts it a
 * little already (switch.css :active), and the same pull must flip it with a mouse and with a finger.
 */
export function swept(dy: number) {
  return Math.max(0, -dy) / TRAVEL;
}

/**
 * Whether a release turns the light on. Only from the dark: dragging never turns it off (Bobby does
 * that, or a click). `vy` is the pointer's velocity at release, px/ms, negative = up.
 */
export function shouldFlip({ lit, swept: p, vy }: { lit: boolean; swept: number; vy: number }) {
  if (lit) return false;
  return p >= FLIP_AT || (vy <= -FLICK && p >= FLICK_MIN);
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
