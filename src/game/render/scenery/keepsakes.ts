import * as THREE from "three";
import type { Extra } from "../../core/types";
import type { Paint } from "../builder";
import type { Stage } from "./shared";

/**
 * What the site tried and gave up, each with something to say where it stands: which of three was
 * chosen, who else hides behind an edge, that Bobby mends as well as he breaks. What moves or shines
 * in them is in render/keepsakes.ts.
 */
const FRAME: Paint = { color: "#6c7371", shine: 0.35, wear: 0.9 };
const PALE: Paint = { color: "#9a9b92", shine: 0.3, wear: 0.9 };
const DARK: Paint = { color: "#1a1e20", shine: 0.5, wear: 0.6 };
const MUTE: Paint = { color: "#4b5251", wear: 0.8 };
const RED: Paint = { color: "#7a2a24", wear: 0.9 };
const THREAD: Paint = { color: "#c4472f", glow: 0.3, wear: 0.2 };
const STEEL: Paint = { color: "#aab0b2", shine: 0.9, wear: 0.3 };
const WOOD: Paint = { color: "#c9a565", glow: 0.12, shine: 0.3, wear: 0.6 };
const TUBE: Paint = { color: "#8a5a58", shine: 0.95, wear: 0.25 };

type Draw = (stage: Stage, e: Extra) => void;

/** Three first screens side by side, each laid out its own way. Only the one that was chosen stands straight. */
const screens: Draw = ({ near }, e) => {
  [-2.3, 0, 2.25].forEach((dx, i) => {
    const rz = [0.12, 0, -0.16][i], s = 1.2;
    const c = Math.cos(rz), k = Math.sin(rz);
    const on = (w: number, h: number, paint: Paint, px: number, py: number, d = 0.05, dz = 0.1) =>
      near.slab(w * s, h * s, d, 0.05, paint, { x: e.x + dx + (px * c - py * k) * s, y: e.y + (px * k + py * c) * s, z: -4.3 + dz, rz });
    on(1.45, 2.3, i === 1 ? PALE : FRAME, 0, 1.15, 0.14, 0);
    on(1.3, 2.14, DARK, 0, 1.15, 0.05, 0.06);
    if (i === 0) for (const [px, py, w, h] of [[-0.3, 1.85, 0.5, 0.5], [0.32, 1.85, 0.5, 0.5], [0, 1.15, 1.12, 0.62], [-0.3, 0.45, 0.5, 0.5], [0.32, 0.45, 0.5, 0.5]]) on(w, h, MUTE, px, py);
    if (i === 1) {
      on(0.95, 0.22, { ...PALE, glow: 0.25 }, 0, 1.55);
      on(0.62, 0.14, MUTE, 0, 1.24);
      on(0.44, 0.2, { color: "#d97757", glow: 0.6, wear: 0.2 }, 0, 0.88);
    }
    if (i === 2) for (let row = 0; row < 7; row++) on(row % 3 ? 1.02 : 0.62, 0.07, row % 3 ? MUTE : PALE, row % 3 ? 0 : -0.2, 1.98 - row * 0.27);
  });
};

/** The page's end, tried three times in small on a table: a round head behind each edge, a little higher every time. */
const models: Draw = ({ near }, { x, y }) => {
  const z = -3.5;
  near.block(x - 2.25, y + 0.85, z, 4.5, 0.1, 1.1, MUTE);
  for (const dx of [-2.05, 1.95]) near.block(x + dx, y, z, 0.1, 0.85, 0.9, DARK);
  [0.1, 0.24, 0.42].forEach((up, i) => {
    const px = x - 1.45 + i * 1.45, py = y + 0.95;
    near.slab(1.2, 1.25, 0.08, 0.05, DARK, { x: px, y: py + 0.62, z: z - 0.3, rz: (i - 1) * 0.02 });
    near.add(new THREE.SphereGeometry(0.4, 20, 14), RED, { x: px, y: py + up, z: z - 0.02 });
    for (const side of [-1, 1]) near.add(new THREE.SphereGeometry(0.06, 10, 8), PALE, { x: px + side * 0.13, y: py + up + 0.17, z: z + 0.33 });
    near.block(px - 0.6, py, z + 0.42, 1.2, 0.2 + i * 0.05, 0.08, FRAME);
  });
};

/** Where the mended draft sits: its middle, and its radius (render/drafts.ts puts it there). */
export const SEWN = { dx: 1.15, z: -2.6, r: 0.6 };

/** Needle and thread by a draft that had come apart: the last stitch is still on the needle. */
const needle: Draw = ({ near }, { x, y }) => {
  const cx = x + SEWN.dx, r = SEWN.r;
  const on = (a: number, b: number): [number, number, number] => [cx + a, y + r + b, SEWN.z + Math.sqrt(Math.max(0, r * r - a * a - b * b)) + 0.02];
  const seam = [on(-0.42, 0.22), on(-0.3, 0.06), on(-0.16, -0.08), on(0.02, -0.2), on(0.2, -0.28)];
  for (let i = 1; i < seam.length; i++) near.cable(seam[i - 1], seam[i], 0, 0.016, THREAD, 2);
  for (const [a, b, c] of seam) near.slab(0.035, 0.2, 0.03, 0.012, THREAD, { x: a, y: b, z: c + 0.01, rz: -0.65 });
  const tilt = 0.34, long = 1.5;
  const eye = { x: x - Math.sin(tilt) * long, y: y + Math.cos(tilt) * long };
  near.cylinder(0.02, long, STEEL, { x: (x + eye.x) / 2, y: (y + eye.y) / 2, z: -2, rz: tilt }, 0.055, 10);
  near.add(new THREE.TorusGeometry(0.1, 0.03, 6, 16), STEEL, { x: eye.x - 0.02, y: eye.y + 0.06, z: -2, rz: tilt });
  near.cable([eye.x, eye.y + 0.05, -2], seam[0], 0.75, 0.014, THREAD, 16);
  // the spool it came off
  for (const dy of [0.04, 0.44]) near.cylinder(0.24, 0.06, WOOD, { x: x - 1.15, y: y + dy, z: -2.3 }, 0.24, 20);
  near.cylinder(0.17, 0.36, THREAD, { x: x - 1.15, y: y + 0.24, z: -2.3 }, 0.17, 18);
};

/** The torch of an early 404, on its side. The light it leaks along the floor is a beam of render/keepsakes.ts. */
const torch: Draw = ({ near }, { x, y }) => {
  const z = -2.4, up = y + 0.4;
  near.cylinder(0.24, 1.7, FRAME, { x: x - 0.4, y: up - 0.06, z, rz: Math.PI / 2 - 0.05 }, 0.24, 22);
  near.cylinder(0.26, 0.6, MUTE, { x: x + 0.7, y: up, z, rz: -Math.PI / 2 - 0.05 }, 0.42, 24);
  near.cylinder(0.38, 0.05, { color: "#ffdf9e", glow: 1.2, wear: 0 }, { x: x + 1.0, y: up + 0.02, z, rz: -Math.PI / 2 - 0.05 }, 0.38, 24);
  near.slab(0.34, 0.14, 0.1, 0.05, RED, { x: x - 0.2, y: up + 0.2, z: z + 0.05 });
};

/** A long tube of neon that goes the way of the cable for a while: a way to follow, and not a spark in it. */
const hose: Draw = ({ near }, { x, y }) => {
  const at = (dx: number, dy: number, z: number) => new THREE.Vector3(x + dx, y + dy, z);
  const path = new THREE.CatmullRomCurve3([at(-4.6, 3.3, -2.9), at(-3.9, 2.2, -2.8), at(-3.6, 0.5, -2.5), at(-2.8, 0.09, -2.2), at(-1.6, 0.08, -1.7), at(-0.4, 0.08, -2.4), at(0.8, 0.08, -1.8), at(1.9, 0.09, -2.3), at(2.6, 0.7, -2.6), at(3, 1.9, -2.8), at(3.4, 2.4, -2.9)]);
  near.add(new THREE.TubeGeometry(path, 90, 0.075, 8), TUBE, {});
  for (const k of [0.16, 0.42, 0.6, 0.84]) {
    const p = path.getPoint(k), t = path.getTangent(k);
    near.cylinder(0.1, 0.1, DARK, { x: p.x, y: p.y, z: p.z, rz: Math.atan2(t.y, t.x) - Math.PI / 2 }, 0.1, 12);
  }
  // it ends in a broken mouth, and the glass that was missing is under it
  near.cylinder(0.11, 0.3, STEEL, { x: x + 3.45, y: y + 2.46, z: -2.9, rz: -0.9 }, 0.11, 12);
  for (const [dx, r] of [[3.1, 0.6], [3.5, 2.1], [3.9, 1.2]]) near.slab(0.22, 0.05, 0.05, 0.02, TUBE, { x: x + dx, y: y + 0.03, z: -2.3 + r * 0.15, ry: r });
};

/** One of the lines that kept the page's sections apart: long, marked all along, and now the way over a hole. `count`: decimeters. */
const ruler: Draw = ({ near }, { x, y, count = 24 }) => {
  const long = count / 10;
  near.slab(long, 0.3, 0.05, 0.02, WOOD, { x: x + long / 2, y: y - 0.16, z: 1.24 });
  for (let i = 1; i < count; i++) {
    const tall = i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.14 : 0.08;
    near.block(x + i / 10 - 0.008, y - 0.03 - tall, 1.28, 0.028, tall, 0.012, DARK);
  }
};

/** A reading glass on a stand, fallen in the way of a lamp: see the beam in render/keepsakes.ts. */
export const LENS = { z: -0.95, y: 0.72, r: 0.5 };
const lens: Draw = ({ near }, { x, y }) => {
  near.add(new THREE.TorusGeometry(LENS.r, 0.06, 10, 36), { color: "#a77c3f", shine: 0.8, wear: 0.5 }, { x, y: y + LENS.y, z: LENS.z, ry: 1.12 });
  near.cylinder(0.035, 0.3, FRAME, { x, y: y + 0.13, z: LENS.z }, 0.035, 8);
  near.cylinder(0.26, 0.06, FRAME, { x, y: y + 0.03, z: LENS.z }, 0.2, 20);
};

/** The frame of a sheet of frosted glass, taller than anyone. */
export const FROSTED = { w: 4.6, h: 3.3, z: -3.7 };
const frosted: Draw = ({ near }, { x, y }) => {
  const { w, h, z } = FROSTED;
  for (const e of [-1, 1]) near.block(x + e * (w / 2 + 0.06) - 0.07, y, z, 0.14, h + 0.3, 0.2, DARK);
  for (const dy of [0.02, h + 0.12]) near.block(x - w / 2 - 0.13, y + dy, z, w + 0.26, 0.14, 0.2, DARK);
  near.block(x - 0.04, y + 0.1, z + 0.04, 0.08, h, 0.1, DARK);
};

export const KEEPSAKES = { screens, models, needle, "torch-lit": torch, hose, ruler, lens, frosted };
