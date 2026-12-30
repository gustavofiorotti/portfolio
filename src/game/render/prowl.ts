import type { Spot } from "../core/types";
import { ARRIVAL, flight, type Flight } from "./arrival";

/**
 * The opening: it goes dark, he is still big with fright, and goes over to where the light was. He
 * finds the wires spitting, sees a spark run down them and out of the page, and dives after it. It
 * falls into the game first and lights the floor; he comes down to it. Seconds since the game took
 * over from the page.
 */
const LOOKED = 1.05;
export const THERE = 2.9;
/** The torn wires spit: he jumps back; again, and by then he is only curious. */
export const SPITS = [3.15, 4.2] as const;
/** The spark that runs down the wire, and he after it. */
export const RUNS = 4.7;
export const DIVE = 5.4;
/** Out of the picture by the bottom. */
const UNDER = 0.68;
/** The spark comes into the game from the top, and reaches the floor (render/ember.ts). */
export const SPARK_IN = 5.95;
export const SPARK_LANDS = SPARK_IN + 0.75;
/** He comes in after it. */
export const HE_IN = SPARK_LANDS + 0.35;
/** The flight has its own look around: by here it is over, and he is already falling. */
const LET_GO = 1.35;
export const PROWL_ARRIVAL = HE_IN + ARRIVAL - LET_GO;
/** What is heard on the way, and when. */
export const PROWL_CUES = [[SPITS[0], "flicker"], [SPITS[0], "startle"], [SPITS[1], "flicker"], [RUNS, "spark"], [SPARK_IN, "ember"], [HE_IN, "flight"]] as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (a: number, b: number, v: number) => Math.sin(clamp((v - a) / (b - a)) * Math.PI) ** 2;

/** Where he stops: beside the light, on the side he comes from. As big as the fright left him: he does not change size. */
export function beside(from: Spot, light: { x: number; y: number }): Spot {
  const { size } = from;
  const side = light.x >= from.x ? -1 : 1;
  return { x: Math.max(size, light.x + side * (size * 0.8 + 34)), y: light.y + size * 0.2, size };
}

export function prowl(from: Spot, to: Spot, light: { x: number; y: number }, s: number, height: number): Flight {
  const there = beside(from, light);
  if (s >= HE_IN) return flight({ x: to.x - to.size * 0.3, y: -to.size, size: to.size * 0.94 }, to, s - HE_IN + LET_GO + 1e-6);
  const way = light.x >= from.x ? 1 : -1;
  const k = smooth(LOOKED, THERE, s);
  // he goes in small hops, feeling his way
  const hops = s > LOOKED && s < THERE ? Math.abs(Math.sin(((s - LOOKED) / (THERE - LOOKED)) * Math.PI * 5)) : 0;
  const { size } = from;
  const [first, second] = SPITS;
  const back = bump(first, first + 0.75, s) * 0.5 + bump(second, second + 0.45, s) * 0.14;
  const near = smooth(first + 0.8, second, s) * (1 - smooth(RUNS + 0.4, DIVE, s));
  const shiver = s > first && s < first + 0.9 ? Math.sin(s * 70) * 0.02 * (1 - (s - first) / 0.9) : 0;
  // over his shoulder, and then to where the light used to come from
  const glance = -way * 0.9 * bump(0.3, LOOKED, s);
  const heading = smooth(LOOKED - 0.25, LOOKED + 0.15, s);
  const dive = Math.max(0, (s - DIVE) / UNDER); // and on, until the light that goes with him is out too
  // the spark is out of the picture before him: he looks down after it, gathers himself, and goes
  const gather = bump(DIVE - 0.3, DIVE + 0.12, s);
  return {
    x: from.x + (there.x - from.x) * k + way * size * (near * 0.16 - back + shiver + 0.7 * smooth(DIVE - 0.15, DIVE + 0.35, s)),
    y: from.y + (there.y - from.y) * k - hops * size * 0.28 - bump(first, first + 0.4, s) * size * 0.35 - gather * size * 0.22 + dive ** 2 * (height + size - there.y),
    size,
    logo: 1 - 0.248 * smooth(0.2, LOOKED, s),
    turn: 0,
    look: glance + heading * way * (1 - 0.4 * smooth(DIVE - 0.35, DIVE, s)),
    nod: 1.2 * smooth(RUNS, RUNS + 0.3, s),
    lean: way * (0.14 * heading * (1 - smooth(THERE - 0.3, THERE, s)) + near * 0.16 - back * 0.4 + 0.3 * smooth(DIVE - 0.1, DIVE + 0.25, s)),
    tall: 1 + (hops - 0.4) * 0.1 * bump(LOOKED, THERE, s) + bump(first, first + 0.35, s) * 0.2 - bump(first + 0.3, first + 0.7, s) * 0.12 - gather * 0.12 + 0.18 * smooth(DIVE + 0.05, DIVE + 0.4, s),
    trail: { x: 0, y: 0 },
    // a long blink: did I go blind?
    lids: 1 - bump(0.12, 0.42, s) - bump(LOOKED - 0.12, LOOKED + 0.06, s) - 0.8 * bump(first, first + 0.2, s),
    landed: false,
  };
}

const fade = (from: number, lasts: number, s: number) => (s < from ? 0 : Math.max(0, 1 - (s - from) / lasts));

/**
 * The light there is on what Bobby broke, `s` seconds into the opening: his own bit of it as he comes
 * `near`, and the sparks. `since`: seconds since it last spat, or -1.
 */
export function glints(at: { x: number; y: number }, gufi: Spot, s: number) {
  const away = Math.hypot(gufi.x - at.x, gufi.y - at.y) - gufi.size;
  // out with him: the spark falls into the game and the page is gone
  const near = s < SPARK_IN ? Math.max(0, 1 - Math.max(0, away) / (gufi.size * 3)) : 0;
  // a spit is two or three flashes, never the same strength
  const spit = s < SPARK_IN ? Math.max(...SPITS.flatMap((t) => [fade(t, 0.09, s), fade(t + 0.13, 0.07, s) * 0.55, fade(t + 0.24, 0.28, s) * 0.85])) : 0;
  const last = SPITS.findLast((t) => s >= t);
  return { near, spit, since: last === undefined ? -1 : s - last, lit: Math.min(1, near * 0.6 + spit) };
}
