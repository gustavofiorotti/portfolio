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
  "glass-hall": mood("#15282c", "#7fb0b2", "#dff6f0", 4.0, 0.42, [0.3, 1, -0.44], 0.06),
  "bobby-corner": mood("#2b1b15", "#a06f49", "#ffd6a0", 4.2, 0.4, [-0.42, 1, -0.36], 0.075),
};

/** Acts that share a theme do not share its light: by section id, over the theme's own. */
const ACTS: Record<string, Mood> = {
  narrow: mood("#1f2422", "#7d8573", "#e9e6b8", 3.8, 0.4, [-0.24, 1, -0.5], 0.066),
  rollers: mood("#1c1613", "#6b5140", "#f0b98a", 3.0, 0.28, [0.2, 1, -0.5], 0.08),
  well: mood("#121c20", "#4d6f74", "#bfe6df", 3.8, 0.44, [0.1, 1, -0.4], 0.055),
  "fuse-room": mood("#14141f", "#4a4b68", "#b3b8ea", 3.2, 0.28, [0.22, 1, -0.5], 0.08),
  circuits: mood("#171a14", "#5d6646", "#e2dc9c", 3.2, 0.3, [-0.2, 1, -0.48], 0.075),
  sign: mood("#171a14", "#5d6646", "#e2dc9c", 3, 0.3, [-0.2, 1, -0.48], 0.075),
  city: mood("#101a1c", "#3f6660", "#bfe8d2", 3.4, 0.36, [0.18, 1, -0.44], 0.06),
  ducts: mood("#201512", "#7a4a3c", "#ffb491", 3.4, 0.38, [0.3, 1, -0.42], 0.07),
  menu: mood("#1b1418", "#6a4a55", "#f3b9b0", 3.2, 0.3, [0.22, 1, -0.5], 0.075),
  icons: mood("#141722", "#4a5a7c", "#bccdf5", 3.2, 0.32, [-0.2, 1, -0.48], 0.07),
  // nothing but the sign lights it
  neon: mood("#0b080b", "#1f1418", "#a8767a", 0.9, 0.08, [0.16, 1, -0.5], 0.08),
  dark: mood("#0e1218", "#39495a", "#9fc0dd", 3.0, 0.34, [0.14, 1, -0.5], 0.08),
  quiet: mood("#1e2529", "#8b979b", "#e8eef0", 4.0, 0.3, [0.26, 1, -0.44], 0.09),
};
const moodOf = (s: Section): Mood => ACTS[s.id] ?? MOODS[s.theme];

/** Meters over which one section's air turns into the next one's. */
const BLEND = 9;

export function newMood(): Mood {
  return { low: new THREE.Color(), high: new THREE.Color(), key: new THREE.Color(), shaft: 0, dir: new THREE.Vector3(0, 1, 0), density: 0 };
}

/** The two sections around `x` and how far into the second one it is (0..1). */
export function sectionsAt(all: Section[], x: number, y = 0): { a: Section; b: Section; k: number } {
  // one that only covers some heights wins over whatever else is at this x
  const floor = all.find((s) => (s.fromY !== undefined || s.toY !== undefined) && x >= s.fromX && x < s.toX && y >= (s.fromY ?? -Infinity) && y < (s.toY ?? Infinity));
  if (floor) return { a: floor, b: floor, k: 0 };
  const sections = all.filter((s) => s.fromY === undefined && s.toY === undefined);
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

export function moodAt(sections: Section[], x: number, out: Mood, y = 0): Mood {
  const { a, b, k } = sectionsAt(sections, x, y);
  const p = moodOf(a);
  const q = moodOf(b);
  out.low.lerpColors(p.low, q.low, k);
  out.high.lerpColors(p.high, q.high, k);
  out.key.lerpColors(p.key, q.key, k);
  out.dir.lerpVectors(p.dir, q.dir, k).normalize();
  out.shaft = THREE.MathUtils.lerp(p.shaft, q.shaft, k);
  out.density = THREE.MathUtils.lerp(p.density, q.density, k);
  return out;
}
