import type { GameView } from "../core/types";

/** Meters behind its true place it is first seen, and seconds until it is really there. */
const BEHIND = 10;
const COMES = 1.1;
/** Shut out, it throws itself at the door twice more, weaker each time, then draws back, faster and faster, before it goes. */
const LUNGE = 0.62;
const STUNNED = LUNGE * 2 + 0.25;
const LEAVES = 1.8;

/**
 * How the dark comes in and goes out. It crawls in from out of the picture and creeps back out of it:
 * it never simply appears or fades where he is looking.
 */
export class DarkFront {
  x = 0;
  way: 1 | -1 = 1;
  power = 0;
  /** How hard it hits what stopped it, in this very frame, 0..1. */
  blow = 0;
  private since = 0;
  private left = Infinity;
  private stoppedAt = 0;

  /** `x`: where it is in this frame; `cut`: he was sent back, so nothing is left of it. */
  follow(dark: GameView["dark"], x: number, dt: number, cut: boolean) {
    this.blow = 0;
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
    const before = this.left;
    this.left = cut ? Infinity : this.left + dt;
    if (before === 0 && !cut) this.blow = 1;
    for (const n of [1, 2]) if (before < LUNGE * n && this.left >= LUNGE * n) this.blow = 1 - n * 0.3;
    const back = Math.max(0, this.left - STUNNED);
    this.power = this.left === Infinity ? 0 : Math.max(0, Math.min(1, (LEAVES - back) / 0.5));
    const drawn = this.left < LUNGE * 2 ? Math.sin((this.left / LUNGE) * Math.PI) ** 2 * (this.left < LUNGE ? 1.5 : 0.8) : 0;
    if (this.power > 0) this.x = this.stoppedAt - this.way * (5 * back * back + drawn);
  }
}
