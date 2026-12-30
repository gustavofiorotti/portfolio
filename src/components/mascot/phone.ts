// Bobby on phones and tablets (below 1024 px): the same character as the desktop's, small, holding a
// light bulb up in his hand. The bulb is the light switch; his body takes the pokes, the petting and
// the throws. He lives in a small box fixed to the screen, with his canvas inside (PhoneRig.tsx).

/** px per scene unit (50 on the desktop); his body is about 2.2 units wide. */
export const PHONE_PPU = 31;
/** His centre, px from the right edge of the screen and from the bottom of its smallest size (svh). */
export const HOME = { right: "clamp(44px, 100vw - 276px, 50px)", bottom: 48 }; // 44 at 320 px, clear of the main button
/** The box he is drawn in (px) and where his centre sits in it: room for the bulb, hops and tilts,
 * and over him for the bulb and its glow at the end of his arm, when he smashes it (game/ui/rip.ts). */
export const BOX = { w: 144, h: 200, x: 70, y: 148 };
/** Hairs: the desktop's coat has 9000 on the body and 1800 on each hand, wasted at this size. */
export const COAT = { body: { count: 1700, width: 0.062 }, hand: { count: 150, width: 0.034 } };

const KEY = "bobby-phone";

/** ?bobby=0 in the address: the page without him, for the visit, to compare. Any other value undoes it. */
export function bobbyOff(search: string): boolean {
  const asked = new URLSearchParams(search).get("bobby");
  try {
    if (asked !== null) sessionStorage.setItem(KEY, asked);
    return sessionStorage.getItem(KEY) === "0";
  } catch {
    return asked === "0"; // private mode
  }
}

/** A touch near his edge still counts: it is pulled onto him (units from his centre). A stroke counts
 * wherever the finger goes (`stroking`), so petting never stops halfway. */
export function forgive(dx: number, dy: number, stroking = false): [number, number] {
  const d = Math.hypot(dx, dy);
  const k = d > 0.75 && (stroking || d < 1.4) ? 0.75 / d : 1;
  return [dx * k, dy * k];
}

// ---- the safety: a phone that cannot keep up gets a plain bulb back ----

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
