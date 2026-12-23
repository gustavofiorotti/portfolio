// The last safety net for Bobby's position: whatever went wrong, he ends up at home.
import { createThrow, type Throw } from "./throw";

/** Seconds on his own (nobody holding him) before he is taken home; the longest throw takes ~8. */
export const OUT_MAX = 14;
export type Lost = { out: number };

/** Every frame: sends him home when his numbers broke or a throw never ended. True if it had to. */
export function bringHome(lost: Lost, th: Throw, layout: { walk: number }, dt: number): boolean {
  const alone = th.mode === "flying" || th.mode === "dizzy" || th.mode === "running";
  // counted in the throw's own time (throw.ts caps each step), so a slow phone is not cut short
  lost.out = alone ? lost.out + Math.min(Math.max(dt, 0), 1 / 15) : 0;
  const broken = ![th.x, th.y, th.vx, th.vy].every(Number.isFinite);
  const walkBroken = !Number.isFinite(layout.walk);
  if (walkBroken) layout.walk = 0;
  if (broken || lost.out > OUT_MAX) {
    Object.assign(th, createThrow());
    lost.out = 0;
    return true;
  }
  return walkBroken;
}
