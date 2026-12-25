import type { GameView } from "./types";

/**
 * Right after the landing Bobby calls from far off in the dark ("Gufi…?") and Gufi answers with his whole
 * body. It is only drawn: the player can walk away at any moment, and nothing waits for it to end.
 */
export type Call = {
  /** Bobby's words are up. */
  speaking: boolean;
  /** Where Gufi looks while he listens (as `Gaze` in render/attention.ts); null: wherever he wants. */
  gaze: { turn: number; side: number; up: number } | null;
  /** What the answer adds to his body. */
  body: Body;
};
type Body = { lift: number; lean: number; tall: number };

/** Seconds since he landed. */
export const CALLS = 1;
export const HEARS = 1.7;
export const ANSWERS = 2.4;
export const HUSH = 4.2;
const LOOKS_AWAY = 5;
/** Still running by then: an answer would come after the words are gone. */
const TOO_LATE = 3.4;
export const NOD = 0.88;

const STILL: Body = { lift: 0, lean: 0, tall: 0 };
export const QUIET: Call = { speaking: false, gaze: null, body: STILL };

/** The answer, `at` 0..1: he draws himself up, bows, and comes back with a small hop. */
const KEYS = [
  { at: 0, up: 0, lean: 0, tall: 0 },
  { at: 0.2, up: -0.14, lean: -0.05, tall: 0.03 },
  { at: 0.5, up: 0.5, lean: 0.18, tall: -0.07 },
  { at: 0.75, up: -0.12, lean: -0.03, tall: 0.05 },
  { at: 1, up: 0, lean: 0, tall: 0 },
];
export function nod(at: number): Body & { up: number } {
  if (at <= 0 || at >= 1) return { ...STILL, up: 0 };
  const i = KEYS.findIndex((k) => k.at > at);
  const [a, b] = [KEYS[i - 1], KEYS[i]];
  const t = (at - a.at) / (b.at - a.at);
  const mix = (k: "up" | "lean" | "tall") => a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t);
  const hop = at > 0.6 && at < 0.95 ? Math.sin(((at - 0.6) / 0.35) * Math.PI) * 0.1 : 0;
  return { up: mix("up"), lean: mix("lean"), tall: mix("tall"), lift: hop };
}

/** One call, once: dying, going back or on to another place ends it for good. Called once per frame he is down.
 * `busy`: a key is held, even if something in the way keeps him from moving. */
export function createCall() {
  let time = 0;
  let answered: number | null = null;
  /** How much of the answer shows: it fades as he walks off in the middle of it. */
  let weight = 1;
  let respawns: number | null = null;
  let over = false;
  return (dt: number, view: Pick<GameView, "respawns" | "gufi">, busy = false): Call => {
    respawns ??= view.respawns;
    over ||= view.respawns !== respawns || view.gufi.dead || time > LOOKS_AWAY;
    if (over) return QUIET;
    time += dt;
    const g = view.gufi;
    const still = !busy && g.grounded && Math.abs(g.vx) < 0.1;
    weight = still ? 1 - (1 - weight) * Math.exp(-12 * dt) : weight * Math.exp(-12 * dt);
    if (still && time >= ANSWERS && time < TOO_LATE) answered ??= time;
    const { up, lift, lean, tall } = nod(answered === null ? 0 : (time - answered) / NOD);
    return {
      speaking: time >= CALLS && time < HUSH,
      gaze: still && time >= HEARS && time < LOOKS_AWAY ? { turn: 0.74, side: 0.06, up: up * weight - 0.08 } : null,
      body: { lift: lift * weight, lean: lean * weight, tall: tall * weight },
    };
  };
}
