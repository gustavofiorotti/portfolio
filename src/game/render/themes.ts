import * as THREE from "three";
import type { Section, Theme } from "../core/types";

/** The air and light of one theme. Between two sections every value blends. */
export type Mood = {
  /** Haze at the bottom and at the top of the view: what everything far away fades into. */
  low: THREE.Color;
  high: THREE.Color;
  /** The light that falls from above, and how much of it hangs in the air as shafts. */
  key: THREE.Color;
  shaft: number;
  /** Where the light comes from (points towards it). Always a little behind the play plane. */
  dir: THREE.Vector3;
  /** How fast things fade with depth. */
  density: number;
};

const mood = (low: string, high: string, key: string, keyGain: number, shaft: number, dir: [number, number, number], density: number): Mood => ({
  low: new THREE.Color(low),
  high: new THREE.Color(high),
  key: new THREE.Color(key).multiplyScalar(keyGain),
  shaft,
  dir: new THREE.Vector3(...dir).normalize(),
  density,
});

export const MOODS: Record<Theme, Mood> = {
  "under-page": mood("#16232a", "#6f8a91", "#d3e6e4", 4.2, 0.42, [0.34, 1, -0.42], 0.075),
  "card-depot": mood("#1d2325", "#858c82", "#efe8cb", 4.0, 0.36, [-0.3, 1, -0.46], 0.07),
  "fuse-room": mood("#15161b", "#49474a", "#c9b49a", 2.8, 0.26, [0.16, 1, -0.5], 0.085),
  "bobby-corner": mood("#2b1b15", "#a06f49", "#ffd6a0", 4.2, 0.4, [-0.42, 1, -0.36], 0.075),
};

/** Meters over which one section's air turns into the next one's. */
const BLEND = 9;

export function newMood(): Mood {
  return { low: new THREE.Color(), high: new THREE.Color(), key: new THREE.Color(), shaft: 0, dir: new THREE.Vector3(0, 1, 0), density: 0 };
}

/** The two sections around `x` and how far into the second one it is (0..1). */
export function sectionsAt(sections: Section[], x: number): { a: Section; b: Section; k: number } {
  let i = sections.findIndex((s) => x < s.toX);
  if (i < 0) i = sections.length - 1;
  const here = sections[i];
  const next = sections[i + 1];
  const prev = sections[i - 1];
  const half = BLEND / 2;
  if (next && x > here.toX - half) return { a: here, b: next, k: THREE.MathUtils.smoothstep(x, here.toX - half, here.toX + half) };
  if (prev && x < here.fromX + half) return { a: prev, b: here, k: THREE.MathUtils.smoothstep(x, here.fromX - half, here.fromX + half) };
  return { a: here, b: here, k: 0 };
}

export function moodAt(sections: Section[], x: number, out: Mood): Mood {
  const { a, b, k } = sectionsAt(sections, x);
  const p = MOODS[a.theme];
  const q = MOODS[b.theme];
  out.low.lerpColors(p.low, q.low, k);
  out.high.lerpColors(p.high, q.high, k);
  out.key.lerpColors(p.key, q.key, k);
  out.dir.lerpVectors(p.dir, q.dir, k).normalize();
  out.shaft = THREE.MathUtils.lerp(p.shaft, q.shaft, k);
  out.density = THREE.MathUtils.lerp(p.density, q.density, k);
  return out;
}
