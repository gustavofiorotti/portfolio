// Where Bobby's hands go for each mood, kept out of the scene (MascotScene) and its frame loop.
import type { Mood } from "./moods";

export type HandPose = { x: number; y: number; z: number };

/** Side `sd` (-1 left, 1 right) at time t. `motion` is 0 with reduced motion; `yawn` 0..1. */
export function handPose(mood: Mood, sd: number, t: number, motion: number, yawn: number): HandPose {
  switch (mood) {
    case "feliz":
      return { x: sd * 1.02, y: -0.2 + (sd > 0 ? Math.sin(t * 10) * 0.12 * motion : 0), z: 0.22 };
    case "susto":
      return { x: sd * 1.05, y: 0.15, z: 0.22 };
    case "irritado": // arms crossed, more or less
      return { x: sd * 0.86, y: -0.3, z: 0.5 };
    case "bravo":
      return { x: sd * 0.98, y: -0.42 + Math.sin(t * 40 + sd) * 0.015 * motion, z: 0.32 };
    case "furioso": // fists up
      return { x: sd * 1.0, y: 0.12 + Math.sin(t * 30 + sd * 2) * 0.06 * motion, z: 0.38 };
    case "sono":
      return { x: sd * (0.96 + yawn * 0.12), y: -0.5 + yawn * 0.75, z: 0.22 };
    case "dor":
      return { x: sd * 0.9, y: -0.05, z: 0.45 };
    default:
      return { x: sd * 1.02, y: -0.36, z: 0.22 };
  }
}
