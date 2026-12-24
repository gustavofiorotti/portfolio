import type { BobbyMood, GufiMood } from "../core/types";
import { ease } from "./spring";

/** The site's eye (Eye.tsx) in numbers: openness, width, lid tilt and height, the ^ of a smile. */
export type Face = { open: number; width: number; lidA: number; lidO: number; happy: number };

const FACES: Record<GufiMood | BobbyMood, Face> = {
  amazed: { open: 1.5, width: 1.3, lidA: 0, lidO: 0.5, happy: 0 },
  calm: { open: 1, width: 1, lidA: 0, lidO: 0.3, happy: 0 },
  scared: { open: 1.38, width: 1.24, lidA: 0, lidO: 0.4, happy: 0 },
  happy: { open: 1, width: 1.05, lidA: 0, lidO: 0.3, happy: 1 },
  strain: { open: 0.8, width: 1.05, lidA: 0.3, lidO: 0.1, happy: 0 },
  sad: { open: 0.88, width: 1, lidA: -0.45, lidO: 0.05, happy: 0 },
  eating: { open: 1, width: 1.05, lidA: 0, lidO: 0.3, happy: 1 },
};

export const newFace = (): Face => ({ ...FACES.calm });

export function moveFace(f: Face, mood: GufiMood | BobbyMood, dt: number) {
  const to = FACES[mood];
  for (const k of ["open", "width", "lidA", "lidO", "happy"] as const) f[k] = ease(f[k], to[k], 13, dt);
}

/** 1 open, 0 shut: a blink every few seconds, at uneven intervals. */
export function blink(t: number, seed: number): number {
  const beat = 3.4;
  const n = Math.floor(t / beat);
  const jitter = (Math.sin((n + seed) * 91.7) * 0.5 + 0.5) * (beat - 0.4);
  const d = (t % beat) - jitter;
  return d < 0 || d > 0.17 ? 1 : Math.abs(d - 0.085) / 0.085;
}
