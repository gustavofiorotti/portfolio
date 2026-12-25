import { STEP } from "./tuning";

/** More than this in one frame (a hiccup, a tab coming back) is dropped instead of replayed. */
const MAX_FRAME = 0.1;

/**
 * Fixed-step clock: turns uneven frame times into whole simulation steps, so the game plays the
 * same at 30, 60 or 120 fps. Returns how far the frame is between the last two steps (0..1).
 */
export function createClock(tick: () => void) {
  let left = 0;
  return (dt: number) => {
    left += Math.min(MAX_FRAME, Math.max(0, dt));
    while (left >= STEP - 1e-9) {
      tick();
      left -= STEP;
    }
    return Math.max(0, left) / STEP;
  };
}
