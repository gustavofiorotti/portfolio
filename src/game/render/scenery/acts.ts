import * as THREE from "three";
import type { Builder, Paint } from "../builder";
import { extrasOf } from "../cast";
import { WALK_Z, walkOf } from "../glimpse";
import type { Glow } from "./fuse-room";
import type { Stage } from "./shared";

/**
 * Each act of the lower store is built out of an idea the site once had and gave up: the year of
 * commits as a city, the opening behind a curtain, every switch that came before the porcelain one.
 */
const STEEL: Paint = { color: "#3a3d40", shine: 0.45, wear: 0.9 };
const DARK: Paint = { color: "#17191b", wear: 0.6 };
const PALE: Paint = { color: "#a19c8e", shine: 0.4, wear: 0.7 };
const RUST: Paint = { color: "#7a4a33", shine: 0.3, wear: 1 };
const EMBER: Paint = { color: "#ff9a3c", glow: 1.7, wear: 0 };

/** `every` meters along the section, where there is floor under all of `w`. */
function* onFloor({ section, floorAt, rnd }: Stage, from: number, to: number, w: number) {
  for (let x = section.fromX + 2, i = 0; x < section.toX - 1; x += rnd.range(from, to), i++) {
    const y = floorAt(x);
    if (y !== null && floorAt(x - w / 2) === y && floorAt(x + w / 2) === y) yield { x, y, i };
  }
}

/** A cable drum lying on its rim, or standing face on. */
function reel(set: Builder, x: number, y: number, z: number, r: number, full: number) {
  const at = { x, y: y + r, rx: Math.PI / 2 };
  for (const dz of [-0.5, 0.5]) set.cylinder(r, 0.12, RUST, { ...at, z: z + dz * r }, r, 30);
  set.cylinder(r * (0.35 + 0.5 * full), r, DARK, { ...at, z }, r * (0.35 + 0.5 * full), 24);
  set.cylinder(r * 0.16, r * 1.3, STEEL, { ...at, z }, r * 0.16, 12);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + x;
    set.slab(r * 0.12, r * 0.5, 0.05, 0.03, DARK, { x: x + Math.sin(a) * r * 0.55, y: y + r + Math.cos(a) * r * 0.55, z: z + r * 0.5 + 0.08, rz: -a });
  }
}

/** Big pipes and drums: what the scrolling of the page used to run on. */
function rollers(stage: Stage): Glow[] {
  const { near, far, section, rnd } = stage;
  const glows: Glow[] = [];
  for (const { x, y, i } of onFloor(stage, 5.5, 8, 2.6)) {
    if (i % 2) reel(near, x, y, -4.6, rnd.range(1, 1.7), rnd());
    else {
      // a pipe comes up, bends and goes off along the wall; the valve still glows on some
      const h = rnd.range(2.6, 4.4);
      near.cylinder(0.32, h, STEEL, { x, y: y + h / 2, z: -4.7 }).cylinder(0.4, 0.2, RUST, { x, y: y + h * 0.6, z: -4.7 });
      near.add(new THREE.TorusGeometry(0.7, 0.32, 10, 14, Math.PI / 2), STEEL, { x: x + 0.7, y: y + h, z: -4.7, rz: Math.PI / 2 });
      near.cylinder(0.32, 2.4, STEEL, { x: x + 1.9, y: y + h + 0.7, z: -4.7, rz: Math.PI / 2 });
      near.add(new THREE.TorusGeometry(0.34, 0.05, 6, 20), i % 4 ? DARK : EMBER, { x, y: y + h * 0.6, z: -4.3 });
      if (i % 4 === 0) glows.push({ x, y: y + h * 0.6, z: -3.6 });
    }
  }
  for (let x = section.fromX - 2; x < section.toX + 4; x += rnd.range(6, 9)) reel(far, x, rnd.range(-3, 2.5), rnd.range(-17, -11), rnd.range(2.4, 4.2), rnd());
  for (const [y, z, r] of [[7.4, -9.6, 0.5], [9.4, -11, 0.8], [-1.6, -10, 0.7]]) far.cylinder(r, section.toX - section.fromX + 8, STEEL, { x: (section.fromX + section.toX) / 2, y, z, rz: Math.PI / 2 });
  return glows;
}

/** The year of commits stood up as a city: a block a day, taller the more was done, and few lights left on. */
function skyline(stage: Stage): Glow[] {
  const { far, section, rnd, ceiling } = stage;
  for (const [z, from, to, w] of [[-9.5, 0.3, 0.72, 1.7], [-15, 0.5, 0.95, 2.5], [-23, 0.7, 1.15, 3.6]]) {
    for (let x = section.fromX - 3 + rnd() * 2; x < section.toX + 5; x += w * rnd.range(1.12, 1.7)) {
      const h = (ceiling + 2) * rnd.range(from, to);
      far.block(x, -8, z, w, h + 8, w, STEEL);
      // floors of little squares on its face, like the grade on the page
      if (z < -16) continue;
      const cell = w / 5;
      for (let i = 0; i < 4; i++) for (let y = h - cell * 1.4; y > h - cell * 13 && y > -4; y -= cell * 1.15) {
        const v = rnd();
        if (v < 0.45) continue;
        far.block(x + cell * (0.35 + i * 1.12), y, z + w / 2 + 0.02, cell * 0.85, cell * 0.85, 0.05, v > 0.985 ? { color: "#7fd08a", glow: 0.75, wear: 0 } : { color: v > 0.75 ? "#34503c" : "#26332c", wear: 0.7 });
      }
    }
  }
  return [];
}

const ROOF: Paint = { color: "#4d5552", shine: 0.4, wear: 0.9 };
/** The greens of the grade on the page, from no commit to many. */
const DAYS: Paint[] = [
  { color: "#1b211e", wear: 0.6 }, { color: "#23382b", wear: 0.7 }, { color: "#2c5138", wear: 0.7 }, { color: "#3f7a4e", glow: 0.12, wear: 0.4 },
];
const LIT: Paint = { color: "#6fe08a", glow: 1.1, wear: 0 };

/** One tower he walks on: a week to a floor, a day to a window, and the ones still lit close under the roof. */
export function tower(set: Builder, s: { x: number; y: number; w: number; h: number }, rnd: Stage["rnd"]) {
  const face = 0.42, top = s.y + s.h, deep = 14;
  // under the lid, never level with it: two faces at one height flicker like a torn shadow
  set.block(s.x, top - deep, face - 1.3, s.w, deep - 0.1, 2.6, DARK);
  set.block(s.x - 0.05, top - 0.14, face - 1.3, s.w + 0.1, 0.14, 2.72, ROOF);
  const n = Math.max(3, Math.round(s.w / 0.52)), cell = (s.w - 0.16) / n;
  for (let row = 0; row * cell < deep - 1; row++) for (let i = 0; i < n; i++) {
    const lit = row < 3 && rnd() < 0.24 - row * 0.06;
    set.block(s.x + 0.08 + cell * (i + 0.09), top - 0.3 - cell * (row + 0.91), face + 0.01, cell * 0.82, cell * 0.82, 0.06, lit || (row === 0 && i === 1) ? LIT : rnd.pick(DAYS));
  }
}

/** The switches that came before: the cord, the lever, the push button, and the one with sun and moon. */
const SWITCHES: ((set: Builder, x: number, y: number, z: number, s: number, on: boolean) => void)[] = [
  (set, x, y, z, s) => {
    set.cylinder(0.34 * s, 0.22 * s, PALE, { x, y, z, rx: Math.PI / 2 }, 0.42 * s, 22);
    set.cable([x, y, z + 0.1 * s], [x + 0.1 * s, y - 1.7 * s, z + 0.1 * s], 0, 0.02 * s, DARK, 3);
    set.add(new THREE.SphereGeometry(0.1 * s, 12, 10), RUST, { x: x + 0.1 * s, y: y - 1.76 * s, z: z + 0.1 * s });
  },
  (set, x, y, z, s, on) => {
    set.slab(0.8 * s, 1.5 * s, 0.2 * s, 0.06 * s, STEEL, { x, y, z }).slab(0.2 * s, 0.9 * s, 0.1 * s, 0.04 * s, DARK, { x, y, z: z + 0.08 * s });
    set.cylinder(0.07 * s, 0.8 * s, RUST, { x, y: y + (on ? 0.28 : -0.28) * s, z: z + 0.36 * s, rx: on ? 0.8 : 2.3 });
  },
  (set, x, y, z, s) => {
    set.slab(1.1 * s, 1.1 * s, 0.16 * s, 0.5 * s, PALE, { x, y, z });
    for (const dx of [-0.24, 0.24]) set.cylinder(0.17 * s, 0.2 * s, dx < 0 ? RUST : DARK, { x: x + dx * s, y, z: z + 0.12 * s, rx: Math.PI / 2 });
  },
  (set, x, y, z, s, on) => {
    set.slab(1.1 * s, 1.75 * s, 0.14 * s, 0.16 * s, PALE, { x, y, z }).slab(0.6 * s, 1.1 * s, 0.14 * s, 0.07 * s, DARK, { x, y, z: z + 0.05 * s });
    set.slab(0.52 * s, 1 * s, 0.14 * s, 0.06 * s, PALE, { x, y, z: z + 0.12 * s, rx: on ? 0.2 : -0.2 });
    set.add(new THREE.CircleGeometry(0.11 * s, 18), RUST, { x, y: y + 0.28 * s, z: z + 0.24 * s, rx: on ? 0.2 : -0.2 });
    set.add(new THREE.TorusGeometry(0.1 * s, 0.025 * s, 6, 16, Math.PI * 1.2), DARK, { x, y: y - 0.26 * s, z: z + 0.22 * s, rz: 2 });
  },
];

function circuits(stage: Stage): Glow[] {
  const { near, far, section, rnd } = stage;
  const glows: Glow[] = [];
  let n = 0;
  for (const { x, y, i } of onFloor(stage, 5.2, 7, 2.8)) {
    // a board on legs, with a few of them still wired
    near.block(x - 1.4, y + 0.7, -4.9, 2.8, 2.7, 0.14, DARK);
    for (const dx of [-1.2, 1.1]) near.block(x + dx, y, -5, 0.1, 3.4, 0.1, STEEL);
    for (const dx of [-0.72, 0.68]) SWITCHES[n++ % 4](near, x + dx, y + 2.15 + rnd.range(-0.1, 0.1), -4.78, 0.92, rnd() > 0.5);
    if (i % 3 === 0) {
      near.add(new THREE.SphereGeometry(0.09, 10, 8), EMBER, { x: x + 1.2, y: y + 3.2, z: -4.76 });
      glows.push({ x: x + 1.2, y: y + 3.1, z: -4 });
    }
  }
  // the whole back wall is them, row over row, getting bigger as they go away
  const [seen] = extrasOf(stage.level, "bobby-far");
  if (seen) {
    // the walk Bobby is seen on, far behind: long, on thin legs, with a wall at its end to vanish behind
    const { x, y } = walkOf(seen);
    far.block(x - 9, y - 0.3, WALK_Z, 24, 0.3, 2.6, STEEL);
    for (let i = 0; i < 6; i++) far.block(x - 8 + i * 4.4, y - 14, WALK_Z - 0.6, 0.24, 13.8, 0.24, DARK);
    far.block(x + 9.4, y - 0.3, WALK_Z + 1.8, 5.4, 9, 0.4, DARK);
  }
  for (const [z, s, step, rows] of [[-9, 1.7, 3.4, 3], [-16, 3, 6, 3]]) {
    for (let x = section.fromX - 2, i = 0; x < section.toX + 3; x += step * rnd.range(0.92, 1.12), i++) for (let j = 0; j < rows; j++) {
      if (rnd() < 0.24) continue;
      // nothing hangs between us and that walk
      if (seen && z > WALK_Z && x > seen.x - 11 && x < seen.x + 13) continue;
      SWITCHES[(i + j * 2) % 4](far, x + rnd.range(-0.2, 0.2), 0.6 + j * step * 0.82 + (i % 2) * 0.5, z, s, rnd() > 0.5);
    }
  }
  return glows;
}

/** The marks a page draws with, as [x, y, length, turn] strokes in a square of side 1. */
const SIGNS: [number, number, number, number][][] = [
  [[0, 0.28, 0.8, 0], [0, 0, 0.8, 0], [0, -0.28, 0.8, 0]],
  [[0, 0, 1, Math.PI / 4], [0, 0, 1, -Math.PI / 4]],
  [[0, 0, 0.9, 0], [0, 0, 0.9, Math.PI / 2]],
  [[-0.24, -0.12, 0.42, -Math.PI / 4], [0.14, 0.04, 0.78, Math.PI / 4]],
  [[0.02, 0.2, 0.6, -Math.PI / 4], [0.02, -0.2, 0.6, Math.PI / 4]],
];

/** Every icon the page ever tried, big and unlit, leaning on the wall or hung behind it. */
function signs(stage: Stage): Glow[] {
  const { near, far, section, rnd, ceiling } = stage;
  const draw = (set: Builder, x: number, y: number, z: number, s: number, kind: number, paint: Paint, tilt: number) => {
    const c = Math.cos(tilt), n = Math.sin(tilt);
    for (const [dx, dy, long, rz] of SIGNS[kind % SIGNS.length]) set.slab(long * s, s * 0.13, s * 0.12, s * 0.05, paint, { x: x + (dx * c - dy * n) * s, y: y + (dx * n + dy * c) * s, z, rz: rz + tilt });
  };
  for (const { x, y, i } of onFloor(stage, 5.2, 7.4, 2.6)) {
    const s = rnd.range(1.9, 2.6);
    near.slab(s * 1.25, s * 1.25, 0.16, s * 0.26, DARK, { x, y: y + s * 0.63, z: -5 }).slab(s * 1.16, s * 1.16, 0.16, s * 0.24, STEEL, { x, y: y + s * 0.63, z: -4.96 });
    draw(near, x, y + s * 0.63, -4.84, s, i + 1, i % 3 ? PALE : RUST, 0);
  }
  let kind = 0;
  for (const [z, size, step] of [[-9.5, 2.4, 4.6], [-16, 4.4, 7.4], [-24, 7, 11]]) {
    for (let x = section.fromX - 3; x < section.toX + 4; x += step * rnd.range(0.85, 1.2)) draw(far, x, rnd.range(0.15, 0.85) * ceiling, z, size, kind++, rnd() > 0.5 ? STEEL : PALE, rnd.range(-0.2, 0.2));
  }
  return [];
}

/** The back of a sign on a roof: its scaffolding, and nothing that gives light. */
function scaffold(stage: Stage): Glow[] {
  const { near, far, section, ceiling, rnd } = stage;
  for (let x = section.fromX + 1; x < section.toX; x += 5.2) {
    far.block(x, -16, -7.4, 0.22, ceiling + 16, 0.22, STEEL);
    for (let y = -6; y < ceiling; y += 4.6) far.slab(6.6, 0.12, 0.1, 0.03, RUST, { x: x + 2.6, y: y + 2.2, z: -7.5, rz: (Math.round(y) % 2 ? 1 : -1) * 0.7 });
  }
  for (const y of [-4, 0.4, 5, 9.6]) far.block(section.fromX - 4, y, -7.3, section.toX - section.fromX + 8, 0.2, 0.3, STEEL);
  for (const { x, y } of onFloor(stage, 5, 7, 2)) {
    // transformers, dead
    near.slab(1.3, rnd.range(1, 1.5), 0.9, 0.08, STEEL, { x, y: y + 0.6, z: -4.6 });
    for (const dx of [-0.3, 0.3]) near.cylinder(0.09, 0.5, PALE, { x: x + dx, y: y + 1.5, z: -4.6 }, 0.05, 10);
  }
  return [];
}

/** A mouth in the wall with its grille; some hang open. */
function vent(set: Builder, x: number, y: number, z: number, r: number, open: boolean) {
  set.add(new THREE.TorusGeometry(r, r * 0.14, 10, 32), STEEL, { x, y, z });
  set.add(new THREE.CircleGeometry(r, 32), DARK, { x, y, z: z - 0.12 });
  for (let i = -2; i <= 2; i++) {
    const dy = i * r * 0.34, w = 2 * Math.sqrt(Math.max(0, r * r - dy * dy));
    set.slab(w, r * 0.1, 0.08, 0.02, RUST, open ? { x: x + r * 0.5, y: y + dy - r * 0.7, z: z + 0.5, rz: -0.5 } : { x, y: y + dy, z: z + 0.04, rx: 0.5 });
  }
}

/** The lungs of the place: ducts as wide as a room, and the machines that still breathe through them. */
function ducts(stage: Stage): Glow[] {
  const { near, far, section, rnd } = stage;
  const glows: Glow[] = [];
  for (const { x, y, i } of onFloor(stage, 5.6, 8.4, 2.8)) {
    if (i % 3 === 1) {
      // a square trunk stepping up the wall
      near.block(x - 0.7, y, -5, 1.4, 2.2, 1, STEEL).block(x - 0.7, y + 2.2, -5, 3, 1.1, 1, STEEL);
      for (const dy of [0.5, 1.4]) near.block(x - 0.76, y + dy, -5, 1.52, 0.1, 1.08, RUST);
      continue;
    }
    const r = rnd.range(0.95, 1.35);
    vent(near, x, y + r + 0.25, -4.9, r, i % 4 === 2);
    if (i % 3 === 0) {
      near.add(new THREE.CircleGeometry(r * 0.5, 24), { color: "#ff8a4a", glow: 0.6, wear: 0 }, { x, y: y + r + 0.25, z: -5 });
      glows.push({ x, y: y + r + 0.25, z: -3.9 });
    }
  }
  const mid = (section.fromX + section.toX) / 2, long = section.toX - section.fromX + 8;
  for (const [y, z, r] of [[6.6, -10, 1.5], [1.4, -13, 2.1], [11, -16, 2.6]]) {
    far.cylinder(r, long, STEEL, { x: mid, y, z, rz: Math.PI / 2 }, r, 22);
    for (let x = section.fromX - 2; x < section.toX + 3; x += 4.6) far.add(new THREE.TorusGeometry(r + 0.05, 0.13, 6, 24), RUST, { x, y, z, ry: Math.PI / 2 });
    for (let x = section.fromX + rnd.range(3, 9); x < section.toX; x += rnd.range(11, 17)) vent(far, x, y, z + r + 0.05, r * 0.55, false);
  }
  return glows;
}

/** One fold after another, from the rail down; `gather` 0..1 is how far it was drawn before it stopped. */
function curtain(set: Builder, x: number, y: number, z: number, w: number, h: number, folds: number, paint: Paint) {
  for (let i = 0; i < folds; i++) {
    const t = i / (folds - 1) - 0.5;
    const r = (w / folds) * (i % 2 ? 0.62 : 0.5);
    set.cylinder(r * 1.15, h, paint, { x: x + t * w, y: y + h / 2, z: z + (i % 2 ? 0 : -0.16), rz: t * 0.03 }, r * 0.85, 10);
  }
}

/** The opening that was going to be a theatre: its curtains never got to open, and now they close. */
function curtains(stage: Stage): Glow[] {
  const { near, far, section, rnd, ceiling } = stage;
  const cloth: Paint = { color: "#4d2024", wear: 0.8 }, old: Paint = { color: "#38323a", wear: 0.8 };
  const glows: Glow[] = [];
  for (const { x, y, i } of onFloor(stage, 7.5, 10.5, 2.4)) {
    if (i % 2) {
      curtain(near, x, y + 0.12, -5.1, rnd.range(1.6, 2.3), ceiling - 1, 6, cloth);
      // tied back with a cord
      near.add(new THREE.TorusGeometry(0.95, 0.06, 6, 20), PALE, { x, y: y + 2, z: -5, rx: Math.PI / 2, s: 1.05 });
    } else {
      // a stage light on its stand, looking at nobody
      near.cylinder(0.05, 2.6, DARK, { x, y: y + 1.3, z: -4.6 });
      for (const a of [-0.5, 0.5]) near.slab(0.07, 0.9, 0.07, 0.03, DARK, { x: x + a * 0.6, y: y + 0.32, z: -4.6, rz: a * 1.7 });
      near.cylinder(0.3, 0.7, STEEL, { x: x + 0.1, y: y + 2.75, z: -4.5, rz: 1.1, ry: 0.3 }, 0.42);
      if (i % 4 === 0) {
        near.add(new THREE.SphereGeometry(0.2, 12, 10), EMBER, { x: x + 0.42, y: y + 2.6, z: -4.35 });
        glows.push({ x: x + 0.5, y: y + 2.5, z: -3.6 });
      }
    }
  }
  for (let x = section.fromX - 3; x < section.toX + 4; x += rnd.range(5.5, 8.5)) curtain(far, x, -3, rnd.range(-15, -9), rnd.range(3, 5), ceiling + 4, 8, rnd() > 0.4 ? cloth : old);
  far.cylinder(0.12, section.toX - section.fromX + 8, STEEL, { x: (section.fromX + section.toX) / 2, y: 9.6, z: -8.6, rz: Math.PI / 2 });
  return glows;
}

/** By section id; an act that is not here keeps its theme's own scenery. */
export const ACT_BACKS: Record<string, (stage: Stage) => Glow[]> = { rollers, well: skyline, city: skyline, circuits, sign: circuits, ducts, menu: signs, icons: signs, neon: scaffold, dark: curtains };
