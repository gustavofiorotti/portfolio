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
export const EAT_TIME = 2.6;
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
  const eaten = tokens ? eat + EAT_TIME : GREET;
  const build = Math.max(ALL_HERE, eaten + 0.6);
  const relight = build + BUILD_TIME;
  return { pour: GREET, gap, eat, eaten, build, relight, end: relight + RELIGHT_TIME + REUNION_TIME };
}
