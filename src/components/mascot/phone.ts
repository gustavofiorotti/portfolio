// Bobby on phones and tablets (below 1024 px): the same character and scene as the desktop's, at a
// size and in a corner that fit a phone. Three arrangements to choose from, picked by ?bobby=1|2|3:
//   1 "beside": a smaller switch with him right next to it
//   2 "behind": he peeks from behind the switch, half covered by it
//   3 "bulb":   no switch: he holds up a light bulb, and tapping it turns the light on and off

export type PhoneId = "1" | "2" | "3";
export type Phone = {
  id: PhoneId;
  /** px per scene unit (50 on the desktop); his body is about 2.2 units wide */
  ppu: number;
  /** his centre, px from the right and bottom edges of the screen */
  right: number;
  bottom: number;
};

export const PHONES: Record<PhoneId, Phone> = {
  "1": { id: "1", ppu: 28, right: 98, bottom: 56 },
  "2": { id: "2", ppu: 32, right: 76, bottom: 62 },
  "3": { id: "3", ppu: 31, right: 78, bottom: 54 },
};

const KEY = "bobby-phone";

/** The arrangement asked for in the address, kept for the visit (the PT/EN link drops the query). */
export function phoneFor(search: string): Phone {
  const asked = new URLSearchParams(search).get("bobby");
  try {
    if (asked && asked in PHONES) sessionStorage.setItem(KEY, asked);
    const kept = sessionStorage.getItem(KEY);
    return PHONES[(kept && kept in PHONES ? kept : "1") as PhoneId];
  } catch {
    return PHONES[(asked && asked in PHONES ? asked : "1") as PhoneId]; // private mode
  }
}

/** How far down (units) he goes to be off the screen, out of the footer's way. */
export const TUCK = 5;

// ---- the safety: a phone that cannot keep up gets the plain switch back ----

const WARM_UP = { frames: 30, ms: 1500 }; // whichever ends first: shaders compile, textures upload
const WINDOW = { frames: 40, ms: 2000 }; // one measure; by time too, or 2 fps would take a minute
const SLOW_MS = 50; // under 20 fps
const MAX_MS = 1000; // a hidden tab is one long frame, not a slow phone
const STRIKES = 2;

export type Choke = { seen: number; seenMs: number; n: number; sum: number; strikes: number };
export const createChoke = (): Choke => ({ seen: 0, seenMs: 0, n: 0, sum: 0, strikes: 0 });

/** One frame of his, with the screen's next one coming `ms` later. True once that was too slow for
 * two measures in a row. */
export function chokes(c: Choke, ms: number): boolean {
  const took = Math.min(ms, MAX_MS);
  if (c.seen < WARM_UP.frames && c.seenMs < WARM_UP.ms) {
    c.seen++;
    c.seenMs += took;
    return false;
  }
  c.sum += took;
  if (++c.n < WINDOW.frames && c.sum < WINDOW.ms) return false;
  c.strikes = c.sum / c.n > SLOW_MS ? c.strikes + 1 : 0;
  c.n = c.sum = 0;
  return c.strikes >= STRIKES;
}

const OFF_KEY = "bobby-off";
/** Remembers for the visit that the 3D was too much for this phone. */
export function rememberChoke() {
  try {
    sessionStorage.setItem(OFF_KEY, "1");
  } catch {
    // private mode: measured again on the next page view
  }
}
export function choked(): boolean {
  try {
    return sessionStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}
