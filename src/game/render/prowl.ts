import type { Spot } from "../core/types";
import { ARRIVAL, flight, type Flight } from "./arrival";

/**
 * The other opening, slower (?jogo=abertura-lenta): it goes dark and he takes it in, looks for the
 * light, goes over to where it was, finds the wires spitting, sees a spark run down them, and only
 * then follows it down. Seconds since the game took over from the page.
 */
export const DARK = 1;
const LOOKED = 2.9;
export const THERE = 5;
/** The torn wires spit: he jumps back; again, and by then he is only curious. */
export const SPITS = [5.25, 6.3] as const;
/** The spark that runs down the wire, and he after it. */
export const RUNS = 6.75;
export const DIVE = 7.7;
/** The flight has its own look around: by here it is over, and he is about to let go. */
const LET_GO = 1.1;
/** On a phone the light was lower than the game's floor: he drops out of the screen, and in again from the top. */
const UNDER = 0.55;
export const PROWL_ARRIVAL = DIVE + UNDER + ARRIVAL - LET_GO;
export const PROWL_FLIES = DIVE + 0.35;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (a: number, b: number, v: number) => Math.sin(clamp((v - a) / (b - a)) * Math.PI) ** 2;

/** Where he stops: beside the light, on the side he comes from, a good deal closer to us. */
export function beside(from: Spot, to: Spot, light: { x: number; y: number }): Spot {
  const size = Math.max(from.size, Math.min(from.size * 2, to.size * 0.85));
  const side = light.x >= from.x ? -1 : 1;
  return { x: Math.max(size, light.x + side * (size * 0.8 + 34)), y: light.y + size * 0.2, size };
}

export function prowl(from: Spot, to: Spot, light: { x: number; y: number }, s: number, height: number): Flight {
  const there = beside(from, to, light);
  const low = there.y > to.y - to.size * 2;
  if (s >= DIVE && !low) return flight(there, to, s - DIVE + LET_GO);
  if (s >= DIVE + UNDER) return flight({ x: to.x + (there.x - to.x) * 0.25, y: -there.size, size: there.size }, to, s - DIVE - UNDER + LET_GO);
  const way = light.x >= from.x ? 1 : -1;
  const k = smooth(LOOKED, THERE, s);
  // he goes in small hops, feeling his way
  const hops = s > LOOKED && s < THERE ? Math.abs(Math.sin(((s - LOOKED) / (THERE - LOOKED)) * Math.PI * 5)) : 0;
  const size = from.size * (there.size / from.size) ** k;
  const [first, second] = SPITS;
  const back = bump(first, first + 0.75, s) * 0.5 + bump(second, second + 0.5, s) * 0.14;
  const near = smooth(first + 0.8, second, s) * (1 - smooth(RUNS + 0.5, DIVE, s));
  const shiver = s > first && s < first + 0.9 ? Math.sin(s * 70) * 0.02 * (1 - (s - first) / 0.9) : 0;
  // one side, the other, and up to where the light used to come from
  const glance = -smooth(DARK, DARK + 0.3, s) + 2 * smooth(DARK + 0.7, DARK + 1.15, s) - 2 * smooth(DARK + 1.4, DARK + 1.7, s) + smooth(LOOKED - 0.3, LOOKED, s);
  const heading = smooth(LOOKED, LOOKED + 0.3, s);
  const drop = clamp((s - DIVE) / UNDER) ** 2 * (height + size - there.y);
  const up = bump(DARK + 1.2, DARK + 2, s);
  return {
    x: from.x + (there.x - from.x) * k + way * size * (near * 0.16 - back + shiver),
    y: from.y + (there.y - from.y) * k - hops * size * 0.28 - bump(first, first + 0.4, s) * size * 0.35 + drop,
    size,
    logo: 1 - 0.248 * smooth(0.3, LOOKED, s),
    turn: 0,
    // the flight takes over looking to our right
    look: glance * (1 - heading) + heading * (way + (1 - way) * smooth(DIVE - 0.35, DIVE, s)),
    nod: -0.8 * up + 1.1 * smooth(RUNS, RUNS + 0.35, s) * (1 - smooth(DIVE - 0.25, DIVE, s)),
    lean: way * (0.14 * heading * (1 - smooth(THERE - 0.3, THERE, s)) + near * 0.16 - back * 0.4),
    tall: 1 + (hops - 0.4) * 0.1 * bump(LOOKED, THERE, s) + bump(first, first + 0.35, s) * 0.2 - bump(first + 0.3, first + 0.7, s) * 0.12 + 0.18 * smooth(DIVE, DIVE + 0.3, s),
    trail: { x: 0, y: 0 },
    // a long blink: did I go blind? and two short ones
    lids: 1 - bump(0.35, 0.75, s) - bump(DARK + 0.42, DARK + 0.58, s) - bump(DARK + 1.72, DARK + 1.86, s) - 0.8 * bump(first, first + 0.2, s),
    landed: false,
  };
}
