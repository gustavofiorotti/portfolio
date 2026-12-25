import { DARK_BLOWS, DARK_ROUND } from "./tuning";
import type { Siege } from "./types";

/** `at`: in the same seconds as `Siege.lasts`. */
export type Blow = { at: number; force: number };

const roundOf = (n: number): Blow[] => (n < 0 ? [] : DARK_BLOWS.map(([at, force]) => ({ at: n * DARK_ROUND + at, force })));

/** What the dark hits the door with after `from` and up to `to`: the picture and the sound share it. */
export function blowsBetween(from: number, to: number): Blow[] {
  const out: Blow[] = [];
  for (let n = Math.max(0, Math.floor(from / DARK_ROUND)); n * DARK_ROUND <= to; n++) out.push(...roundOf(n).filter((b) => b.at > from && b.at <= to));
  return out;
}

/** The last blow and the next one, seen from `time`. */
export function blowsAround(time: number): { last: Blow | null; next: Blow } {
  const n = Math.floor(time / DARK_ROUND);
  const near = [n - 1, n, n + 1].flatMap(roundOf);
  const i = near.findIndex((b) => b.at > time);
  return { last: near[i - 1] ?? null, next: near[i] };
}

/** Seconds of blows so far; null while there is nobody to hear them. */
export const besieged = (siege: Siege | null): number | null => (siege && !siege.over ? siege.lasts : null);
