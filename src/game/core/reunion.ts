import { RELIGHT_TIME, REUNION_TIME } from "./tuning";

/** What happens once he is beside Bobby, in seconds since then. Without tokens nothing is poured or eaten. */
export type Reunion = {
  /** The first token leaves him, and how long until the next one. */
  pour: number;
  gap: number;
  eat: number;
  eaten: number;
  /** They all put the switch back together. */
  build: number;
  /** Its key goes down and the light sets out for the page. */
  relight: number;
  end: number;
};

/** First of all they are only glad to see each other: that is what he came for. */
const GREET = 1.5;
/** The first ones he eats one at a time, in bites; the rest he tips into his mouth, one after another. */
const SAVOURED = 2;
export const SAVOUR = 1.55;
const TIPPED = 1.3;
/** One he holds goes up over his head first, for everyone to see; the others straight in. Seconds from the bowl. */
export const RAISED = [0.32, 0.6] as const;
export const toMouth = (held: boolean) => (held ? 0.8 : 0.32);
/** The bites of one he holds, from there. */
export const BITES = [0.06, 0.28, 0.5] as const;
/** When each token leaves the bowl, from the first one on. `held`: he takes it in his hands. */
export function mouthfuls(tokens: number): { at: number; held: boolean }[] {
  const rest = Math.max(0, tokens - SAVOURED);
  return Array.from({ length: tokens }, (_, i) => (i < SAVOURED ? { at: i * SAVOUR, held: true } : { at: SAVOURED * SAVOUR + 0.35 + ((i - SAVOURED) / Math.max(1, rest)) * TIPPED, held: false }));
}
/** With the last swallow. */
export const eatTime = (tokens: number) => (tokens ? Math.min(tokens, SAVOURED) * SAVOUR + (tokens > SAVOURED ? 0.35 + TIPPED : 0) + 0.45 : 0);
/** A token on its way to the bowl. */
export const POUR_FLIES = 0.6;
/** The drafts have come all the way in by then. */
const ALL_HERE = 4.8;

/** When each piece is thrown into place, after `build`: one a draft, and the key, which Bobby had kept. */
export const FIX_AT = [0.3, 1.1, 1.9, 2.9] as const;
export const FIX_FLIES = 0.6;
export const BUILD_TIME = 4.7;

export function reunionOf(tokens: number): Reunion {
  const gap = tokens ? Math.min(0.34, 3.4 / tokens) : 0;
  const eat = tokens ? GREET + (tokens - 1) * gap + POUR_FLIES + 0.35 : GREET;
  const eaten = tokens ? eat + eatTime(tokens) : GREET;
  const build = Math.max(ALL_HERE, eaten + 0.6);
  const relight = build + BUILD_TIME;
  return { pour: GREET, gap, eat, eaten, build, relight, end: relight + RELIGHT_TIME + REUNION_TIME };
}
