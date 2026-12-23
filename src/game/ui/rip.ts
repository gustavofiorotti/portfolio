// The moment Bobby breaks the light, second by second. Everything that takes part (his hand and body,
// the 3D switch or the bulb, the header's Gufi, the dark) reads this one clock, so they stay together.

/** Three blows, each one harder: it cracks, it hangs crooked, it bursts. */
export const BLOWS = [0.35, 0.95, 1.7] as const;
/** The last blow: the light is broken. */
export const RIP = BLOWS[2];
/** All is black, and the game takes over (opening.css is timed to it). */
export const BREAK_S = 4.2;

let startedAt: number | null = null;
export function startRip(on: boolean) {
  startedAt = on ? performance.now() : null;
}
/** Seconds since he grabbed the light; -1 when nothing of this is going on. */
export const ripSeconds = () => (startedAt === null ? -1 : (performance.now() - startedAt) / 1000);

const out = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const clamp = (u: number) => Math.min(1, Math.max(0, u));

const WIND_UP = 0.3; // s before a blow his fist starts to go back
const STRIKE = 0.09; // and how long the blow itself takes

/** 1 = fist drawn all the way back, 0 = on the switch. Between blows it rests halfway. */
export function drawnBack(t: number): number {
  let at = 0.35;
  for (const blow of BLOWS) {
    if (t < blow - WIND_UP) return at;
    if (t < blow - STRIKE) return at + (1 - at) * out((t - blow + WIND_UP) / (WIND_UP - STRIKE));
    if (t < blow) return 1 - clamp((t - blow + STRIKE) / STRIKE) ** 2;
    at = 0.35 * out((t - blow - 0.05) / 0.22);
  }
  return at;
}

/** How long his fist stays busy with the switch; after that he glares at what he did, fists up. */
export const FIST_S = RIP + 0.45;

/** The switch on the wall, for the page's own drawing of it: px (y down) and degrees. */
export function switchPose(t: number): { x: number; y: number; turn: number } {
  let x = 0, turn = 0;
  if (t >= BLOWS[0]) turn += 3 * out((t - BLOWS[0]) / 0.08);
  if (t >= BLOWS[1]) { turn += 11 * out((t - BLOWS[1]) / 0.1); x += 3; }
  for (const blow of BLOWS) {
    const since = t - blow;
    if (since > 0 && since < 0.4) turn += Math.sin(since * 60) * 4 * (1 - since / 0.4);
  }
  if (t < RIP) return { x, y: 0, turn };
  const fall = t - RIP;
  return { x: x + 40 * fall, y: -120 * fall + 1300 * fall * fall, turn: turn + 150 * fall };
}

/** On phones: the hand that holds the bulb (scene units from his middle) smashes it down, three times. */
export function bulbSmash(t: number): [number, number, number] {
  if (t > FIST_S) {
    const back = out((t - FIST_S) / 0.5);
    return [0.72 + back * 0.2, -0.4 + back * 0.7 + Math.sin(t * 40) * 0.04 * back, 0.6];
  }
  const up = drawnBack(t);
  return [0.72 + up * 0.14, -0.4 + up * 1.5, 0.6 - up * 0.26];
}
