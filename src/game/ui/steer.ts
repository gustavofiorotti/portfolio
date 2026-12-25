/**
 * Which way the left thumb points. Fingers slide between the two arrows without being lifted, and
 * a second one may land before the first leaves: the last to arrive leads.
 */
export type Way = "left" | "right";

const GRIP = 8; // px past the middle before it turns: a resting thumb trembles

export function createSteer() {
  const fingers = new Map<number, Way>();
  const now = (): Way | null => [...fingers.values()].at(-1) ?? null;
  return {
    /** `offset`: px from the middle of the two arrows, positive to the right. */
    down(id: number, offset: number) {
      fingers.delete(id);
      fingers.set(id, offset < 0 ? "left" : "right");
      return now();
    },
    move(id: number, offset: number) {
      const way = fingers.get(id);
      if (way && (way === "left" ? offset > GRIP : offset < -GRIP)) fingers.set(id, offset < 0 ? "left" : "right");
      return now();
    },
    up(id: number) {
      fingers.delete(id);
      return now();
    },
  };
}
