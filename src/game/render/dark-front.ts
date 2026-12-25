import { besieged, blowsAround, blowsBetween } from "../core/siege";
import type { GameView, Siege } from "../core/types";

/** Meters behind its true place it is first seen, and seconds until it is really there. */
const BEHIND = 10;
const COMES = 1.1;
/** Meters it presses past the face of the door, so all of it is up against the steel, and how far it takes its run. */
const PRESSED = 5;
const RUN = 7;
/** The longer it has, the further back it goes: meters more for each second. */
const FURTHER = 2.6;
/** Seconds of its last rush at the door. */
const RUSH = 0.2;
/** The picture waits for the first blows, no longer. */
const HELD = 2.3;

/**
 * How the dark comes in and where it stays. It crawls in from out of the picture, and once a door
 * shuts it out it is there for good: throwing itself at the steel while he can hear it, and then
 * just lying against it.
 */
export class DarkFront {
  x = 0;
  way: 1 | -1 = 1;
  power = 0;
  /** How hard it hits the door, in this very frame, 0..1. */
  blow = 0;
  /** How much of it still squeezes through around the door, 0..1. */
  leak = 0;
  /** Just shut out: the picture stays to see it held. */
  held = false;
  /** The face of the door that keeps it out; null: nothing does. */
  wall: number | null = null;
  private since = 0;
  /** Seconds at the door as of the last frame; null: not at it. */
  private at: number | null = null;

  /** `x`: where it is in this frame; `cut`: he was sent back, so nothing is left of what it was doing. */
  follow(dark: GameView["dark"], x: number, siege: Siege | null, dt: number, cut: boolean, still = false) {
    this.blow = 0;
    this.wall = siege && !dark ? siege.x : null;
    if (cut) this.since = this.leak = 0;
    if (dark) {
      this.since += dt;
      this.at = null;
      this.held = false;
      this.way = dark.dir;
      const late = 1 - Math.min(1, this.since / COMES);
      this.x = x - dark.dir * BEHIND * late * late;
      this.power = 1;
      return;
    }
    this.since = 0;
    this.leak *= Math.exp(-dt * 4.5);
    const there = this.power > 0 && !cut;
    this.power = siege ? 1 : 0;
    const now = besieged(siege);
    if (siege) {
      const wanted = siege.x + siege.dir * (now === null || still ? PRESSED : pressed(now));
      this.way = siege.dir;
      // left in the middle of a run, it does not jump back to the door
      this.x = now === null && there ? this.x + (wanted - this.x) * (1 - Math.exp(-dt * 2)) : wanted;
      if (now !== null) for (const b of blowsBetween(this.at ?? 0, now)) this.blow = this.leak = b.force;
    }
    this.held = now !== null && now < HELD;
    this.at = now;
  }

  /**
   * What it leaves of a lamp at `x`, 0..1: out where it has been, and sputtering (`falters`: in this
   * very frame) where it is about to be. It presses past the door, but not one lamp on the other side fails.
   */
  spares(x: number, falters: boolean): number {
    if (this.wall !== null && (x - this.wall) * this.way >= 0) return 1;
    const ahead = (x - this.x) * this.way;
    return 1 - this.power * (1 - (ahead < 0 ? 0 : ahead < 5 && falters ? 0.35 : 1));
  }
}

/** Against the door at each blow, slowly drawn back after it, and then all at once. */
function pressed(time: number): number {
  const { last, next } = blowsAround(time);
  if (!last) return PRESSED * (time / next.at);
  const gap = next.at - last.at;
  const since = time - last.at, rush = gap - RUSH;
  const away = since < rush ? Math.sin((Math.PI / 2) * (since / rush)) ** 2 : 1 - ((since - rush) / RUSH) ** 2;
  return PRESSED - (RUN + FURTHER * gap) * (0.4 + next.force * 0.6) * away;
}
