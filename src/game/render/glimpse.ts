/** Bobby seen once from afar, long before the end: where he stands, sees Gufi, jumps and runs. */

/** How far behind the way his walk is, and how high over the floor. */
export const WALK_Z = -14;
export const walkOf = (at: { x: number; y: number }) => ({ x: at.x + 1, y: at.y + 1.9 });

/** Seconds: he turns, jumps, and is off. */
const TURNED = 0.45;
const JUMPED = 1;
const OFF = 1.25;
/** Behind the wall at the end of the walk. */
const HIDDEN = 12;

export type Glimpse = { x: number; hop: number; yaw: number; lean: number; scared: boolean; seen: boolean };

/** `t`: seconds since he saw Gufi, or -1 while he has not. */
export function glimpseAt(t: number, clock: number): Glimpse {
  // his back half turned, busy with what he left there
  if (t < 0) return { x: 0, hop: 0, yaw: 2.3 + Math.sin(clock * 0.7) * 0.2, lean: 0.05, scared: false, seen: true };
  if (t < JUMPED) {
    const k = Math.max(0, (t - TURNED) / (JUMPED - TURNED));
    return { x: 0, hop: Math.sin(k * Math.PI) * 0.55, yaw: -0.35, lean: -0.08, scared: true, seen: true };
  }
  if (t < OFF) return { x: 0, hop: 0, yaw: 0.6, lean: -0.05, scared: true, seen: true };
  const run = t - OFF;
  const x = run * 4.4 - (1 - Math.exp(-run * 3)) * 0.9;
  return { x, hop: Math.abs(Math.sin(run * 9)) * 0.38, yaw: 1.25, lean: 0.16, scared: true, seen: x < HIDDEN };
}
