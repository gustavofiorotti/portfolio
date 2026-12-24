import { DARK_BLOWS } from "../core/tuning";
import type { GameView } from "../core/types";

/** Meters behind its true place it is first seen, and seconds until it is really there. */
const BEHIND = 10;
const COMES = 1.1;
/** Shut out, it throws itself at the door again and again, weaker each time, then draws back, faster and faster, before it goes. */
const STUNNED = DARK_BLOWS[DARK_BLOWS.length - 1][0] + 0.35;
/** Meters it presses past where it was stopped, so all of it is up against the steel, and how far it takes its run. */
const PRESSED = 5;
const RUN = 7;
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
  /** How much of it still squeezes through around the door, 0..1. */
  leak = 0;
  /** Shut out, and at the door. */
  get held() {
    return this.left > 0 && this.left < STUNNED;
  }
  private since = 0;
  private left = Infinity;
  private stoppedAt = 0;

  /** `x`: where it is in this frame; `cut`: he was sent back, so nothing is left of it. */
  follow(dark: GameView["dark"], x: number, dt: number, cut: boolean) {
    this.blow = 0;
    if (dark) {
      if (cut || this.left > 0) this.since = 0;
      this.left = this.leak = 0;
      this.since += dt;
      this.way = dark.dir;
      const late = 1 - Math.min(1, this.since / COMES);
      this.x = this.stoppedAt = x - dark.dir * BEHIND * late * late;
      this.power = 1;
      return;
    }
    const before = this.left;
    this.left = cut ? Infinity : this.left + dt;
    this.leak = cut ? 0 : this.leak * Math.exp(-dt * 4.5);
    if (!cut) for (const [at, force] of DARK_BLOWS) if (before < at && this.left >= at) this.blow = this.leak = force;
    const back = Math.max(0, this.left - STUNNED);
    this.power = this.left === Infinity ? 0 : Math.max(0, Math.min(1, (LEAVES - back) / 0.5));
    if (this.power > 0) this.x = this.stoppedAt + this.way * (this.pressed() - 8 * back * back);
  }

  /** Against the door at each blow, and drawn back between one and the next. */
  private pressed(): number {
    const i = DARK_BLOWS.findIndex(([at]) => this.left < at);
    if (i < 0) return PRESSED;
    if (i === 0) return PRESSED * (this.left / DARK_BLOWS[0][0]);
    const [[from], [to, force]] = [DARK_BLOWS[i - 1], DARK_BLOWS[i]];
    const k = (this.left - from) / (to - from);
    // slowly back, and then all at once
    return PRESSED - RUN * (0.4 + force * 0.6) * Math.sin(Math.PI * k ** 0.7) ** 2;
  }
}
