// Where Bobby's hands go for each mood, kept out of the scene (MascotScene) and its frame loop.
import type { Mood } from "./moods";

export type HandPose = { x: number; y: number; z: number };

/**
 * Phones: the right hand holds the light bulb up, whatever his mood. Through a press (`p` 0..1) it
 * dips and comes back up, like someone shaking a bulb awake; `shake` -1..1 trembles with rage.
 */
export function bulbHand(p: number, shake: number): [number, number, number] {
  return [0.78, 0.92 - Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.26 + shake * 0.05, 0.34];
}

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

/** The fist that breaks the switch at `at`: `back` 1 = drawn back over his shoulder, 0 = on it. */
export function punch(at: HandPose, back: number): HandPose {
  return { x: at.x - back * 0.62, y: at.y + back * 0.42, z: at.z + back * 0.5 };
}
