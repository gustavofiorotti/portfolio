// What Bobby says around a drag and throw. Pure: the scene calls it every frame with the throw's
// mode and the frame clock, and passes on what it returns to the speech bubble.
import type { ThrowMode } from "./throw";

/** Lines a drag and throw bring. Letting go of a held Bobby always throws him (throw.ts release). */
export type ThrowSay = "held" | "thrown" | "landed";

/** Seconds between his complaints while he is held (each bubble shows 2.4 s). */
export const HELD_EVERY = 3;

export type ThrowTalk = { last: ThrowMode; nextHeld: number };

export const createThrowTalk = (): ThrowTalk => ({ last: "home", nextHeld: 0 });

export function throwTalk(k: ThrowTalk, mode: ThrowMode, t: number): ThrowSay | null {
  const before = k.last;
  k.last = mode;
  if (mode === "held") {
    if (before !== "held") k.nextHeld = t; // complains as soon as the drag starts
    if (t < k.nextHeld) return null;
    k.nextHeld = t + HELD_EVERY;
    return "held";
  }
  if (before === "held") return "thrown"; // the held bubble goes with it (SpeechBubble)
  if (mode === "dizzy" && before !== "dizzy") return "landed";
  return null;
}
