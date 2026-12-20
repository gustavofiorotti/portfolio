/**
 * Bobby turning the light off, as timings and plans that don't touch the DOM. The visitor turns
 * the room light on; after LIT_MS Bobby, angry, sends his hand to the switch. The second time he
 * does it in one visit he slams it so hard that the last 4 falls off the sign, knocking letters of
 * the typed address and leaving the home button crooked until the page is reloaded.
 */

/** Light on until Bobby reaches for the switch. */
export const LIT_MS = 1200;
/** From the light coming on to Bobby's angry eyes. */
export const ANGRY_MS = 350;
/** The hand's trip to the switch and back: a plain press, and the harder slam of the second time. */
export const REACH_MS = 900;
export const SLAM_MS = 760;
/** Share of the trip at which the hand hits the switch (and the light goes off). */
export const PRESS_AT = 0.55;

/** When the room goes dark again, counted from the visitor's press. */
export function offDelay(slam: boolean, reduce: boolean): number {
  if (reduce) return LIT_MS;
  return LIT_MS + Math.round((slam ? SLAM_MS : REACH_MS) * PRESS_AT);
}

/** Keyframes of the hand flying `dx`,`dy` px to the switch, squashing on it and coming back. */
export function handKeyframes(dx: number, dy: number, slam: boolean): Keyframe[] {
  const at = (x: number, y: number, sx = 1, sy = 1) => `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
  return [
    { transform: at(0, 0), easing: slam ? "cubic-bezier(.5,0,.8,.4)" : "cubic-bezier(.3,.7,.2,1)" },
    { transform: at(dx - (slam ? 14 : 0), dy - (slam ? 10 : 0), slam ? 1.08 : 1), offset: PRESS_AT - 0.08, easing: "ease-in" },
    { transform: at(dx, dy + (slam ? 6 : 4), slam ? 1.28 : 1.12, slam ? 0.66 : 0.84), offset: PRESS_AT, easing: "ease-out" },
    { transform: at(dx, dy), offset: PRESS_AT + 0.1, easing: "cubic-bezier(.4,0,.2,1)" },
    { transform: at(0, 0) },
  ];
}

/** The fallen 4 is all but dark: a trace of glow over its unlit face, enough to read a broken 4. */
export const FALLEN_LEVEL = 0.02;
/** Drop (px at 28px text) and tilt (deg) of the knocked letters, repeating in order: small, so the text still reads. */
export const KNOCKS: ReadonlyArray<readonly [number, number]> = [
  [6, -16], [10, 20], [4, -9], [12, 24], [5, 12], [9, -18], [7, 14],
];
/** The 4's fall: a wobble on the sign, the drop, the bounce on the floor. */
export const FALL = { wobble: 140, drop: 720, settle: 220, turn: 96 } as const;

type Box = { left: number; right: number; top: number; bottom: number };
/** A letter the 4 can knock: its box, and the key it is knocked by. */
export type Letter = Box & { key: number };
export type Fallen = { dx: number; dy: number; turn: number };
export type Topple = {
  fallen: Fallen;
  /** Knocked letters (address and message), by key: [drop px, tilt deg]. */
  knocked: Record<number, readonly [number, number]>;
  /** When (ms from the slam) the 4 passes the address, the button, and lands. */
  knockAt: number;
  tiltAt: number;
  landAt: number;
};

/**
 * Where the last 4 lands (lying on the floor, at the bottom of `floor`), which letters it knocks on
 * the way (every one under the band it falls through, whatever its place in the address or the
 * message), and when. On a phone it lands to the left, clear of Bobby.
 */
export function planTopple({ four, letters, home, floor, phone }: { four: Box; letters: Letter[]; home: Box | null; floor: Box; phone: boolean }): Topple {
  const w = four.right - four.left;
  const h = four.bottom - four.top;
  const cx = (four.left + four.right) / 2;
  const cy = (four.top + four.bottom) / 2;
  const landX = phone ? floor.left + (floor.right - floor.left) * 0.3 : cx - 110;
  // lying on its side, the 4 is as tall as it was wide
  const landY = floor.bottom - w / 2 - (phone ? 14 : 26);
  const fallen = { dx: Math.round(landX - cx), dy: Math.round(landY - cy), turn: FALL.turn };
  const lo = Math.min(four.left, landX - h / 2) - 6;
  const hi = Math.max(four.right, landX + h / 2) + 6;
  const knocked: Record<number, readonly [number, number]> = {};
  let k = 0;
  for (const b of letters) {
    const x = (b.left + b.right) / 2;
    // a hidden letter (the other language) has an empty box
    if (b.right > b.left && x > lo && x < hi) knocked[b.key] = KNOCKS[k++ % KNOCKS.length];
  }
  // a fall from rest: the share of the drop covered grows with the square root of the time
  const span = Math.max(1, landY + w / 2 - four.bottom);
  const when = (y: number) => FALL.wobble + FALL.drop * Math.sqrt(Math.min(1, Math.max(0, (y - four.bottom) / span)));
  const first = letters.find((b) => b.right > b.left);
  const pathY = first ? (first.top + first.bottom) / 2 : four.bottom;
  return {
    fallen,
    knocked,
    knockAt: Math.round(when(pathY)),
    tiltAt: Math.round(when(home ? home.top : landY)),
    landAt: FALL.wobble + FALL.drop + FALL.settle,
  };
}

/** Keyframes of the 4's fall to `fallen`: a wobble, the drop with a turn, a small bounce. */
export function fallKeyframes({ dx, dy, turn }: Fallen): Keyframe[] {
  const total = FALL.wobble + FALL.drop + FALL.settle;
  const tf = (x: number, y: number, r: number) => `translate(${x}px, ${y}px) rotate(${r}deg)`;
  return [
    { transform: tf(0, 0, 0), easing: "ease-out" },
    { transform: tf(4, -6, 7), offset: FALL.wobble / total, easing: "cubic-bezier(.5,0,1,1)" },
    { transform: tf(dx * 0.9, dy, turn - 8), offset: (FALL.wobble + FALL.drop) / total, easing: "ease-out" },
    { transform: tf(dx * 0.96, dy - 18, turn - 3), offset: (FALL.wobble + FALL.drop + FALL.settle / 2) / total, easing: "ease-in" },
    { transform: tf(dx, dy, turn) },
  ];
}
