import type { Input } from "./sim";
import type { GufiView, Rect } from "./types";

/** What a key does, for the drawings of the first screen: each goes away as soon as he has used it. */
export type Hint = keyof Input;
export const HINTS: readonly Hint[] = ["left", "right", "jump"];

/** How close something in the way has to be, in meters, for the jump to be shown. */
const AHEAD = 2.6;

const inTheWay = (r: Rect, g: Pick<GufiView, "x" | "y" | "facing">) => {
  const near = g.facing > 0 ? r.x - g.x : g.x - (r.x + r.w);
  return near > 0 && near < AHEAD && r.y + r.h > g.y + 0.3 && r.y < g.y + 1;
};

/**
 * The first screen teaches the keys, one need at a time: both ways to walk, and at the first thing in
 * the way, the jump. Returns what to show now, called once per step.
 */
export function createLesson(solids: readonly Rect[]) {
  const known: Record<Hint, boolean> = { left: false, right: false, jump: false };
  let blocked = false;
  return (pressed: Input, g: Pick<GufiView, "x" | "y" | "facing">): Hint[] => {
    for (const h of HINTS) known[h] ||= pressed[h];
    // he can walk: what matters now is this
    if (!blocked && !known.jump && (known.left || known.right) && solids.some((r) => inTheWay(r, g))) blocked = known.left = known.right = true;
    return HINTS.filter((h) => !known[h] && (h !== "jump" || blocked));
  };
}
