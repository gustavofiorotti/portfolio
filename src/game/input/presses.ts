import type { Input } from "../core/sim";

/**
 * Turns presses into what one simulation step reads. A tap can start and end between two steps (a
 * slow frame, a quick thumb): it is kept until a step has seen it, or the jump would be lost.
 */
export function createPresses() {
  const held: Input = { left: false, right: false, jump: false };
  let tapped = false;
  return {
    set(key: keyof Input, on: boolean) {
      held[key] = on;
      if (key === "jump" && on) tapped = true;
    },
    release() {
      held.left = held.right = held.jump = tapped = false;
    },
    /** Read once per step. */
    take(): Input {
      const now = { ...held, jump: held.jump || tapped };
      tapped = false;
      return now;
    },
  };
}
export type Presses = ReturnType<typeof createPresses>;
