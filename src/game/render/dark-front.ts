import type { GameView } from "../core/types";

/** Meters behind its true place it is first seen, and seconds until it is really there. */
const BEHIND = 10;
const COMES = 1.1;
/** Beaten, it stays a moment where the light stopped it, then draws back, faster and faster, before it goes. */
const STUNNED = 0.45;
const LEAVES = 1.8;

/**
 * How the dark comes in and goes out. It crawls in from out of the picture and creeps back out of it:
 * it never simply appears or fades where he is looking.
 */
export class DarkFront {
  x = 0;
  way: 1 | -1 = 1;
  power = 0;
  private since = 0;
  private left = Infinity;
  private stoppedAt = 0;

  /** `x`: where it is in this frame; `cut`: he was sent back, so nothing is left of it. */
  follow(dark: GameView["dark"], x: number, dt: number, cut: boolean) {
    if (dark) {
      if (cut || this.left > 0) this.since = 0;
      this.left = 0;
      this.since += dt;
      this.way = dark.dir;
      const late = 1 - Math.min(1, this.since / COMES);
      this.x = this.stoppedAt = x - dark.dir * BEHIND * late * late;
      this.power = 1;
      return;
    }
    this.left = cut ? Infinity : this.left + dt;
    const back = Math.max(0, this.left - STUNNED);
    this.power = this.left === Infinity ? 0 : Math.max(0, Math.min(1, (LEAVES - back) / 0.5));
    if (this.power > 0) this.x = this.stoppedAt - this.way * 5 * back * back;
  }
}
