import * as THREE from "three";
import type { Builder, Paint } from "../builder";
import { starMark } from "../props";

const PAPER: Paint = { color: "#c2a27c", wear: 0.7 };
const BACK: Paint = { color: "#8d7252", wear: 0.8 };
const FOLD: Paint = { color: "#a88a67", wear: 0.8 };
const INSIDE: Paint = { color: "#1c120b", wear: 0.4 };
const MARK: Paint = { color: "#d97757", glow: 0.4, wear: 0.3 };

type At = { x: number; y: number; z: number };
const poly = (points: number[][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/**
 * A sack of tokens ripped open from the top and licked clean: the back still stands, the front hangs
 * down in two flaps with the print cut in half, and between them one looks into nothing. `way`: 1 or
 * -1, the side it sags to.
 */
export function tornSack(set: Builder, at: At, s: number, way: number) {
  const place = (z: number, rz = 0) => ({ x: at.x, y: at.y, z: at.z + z * s, s, rz: rz * way });
  const flip = (points: number[][]) => poly(points.map(([x, y]) => [x * way, y]));
  // the back, its top edge all teeth
  set.extrude(flip([[-0.42, 0], [0.42, 0], [0.47, 0.3], [0.44, 0.72], [0.36, 0.9], [0.27, 0.78], [0.2, 1.02], [0.08, 0.86], [-0.02, 1.08], [-0.14, 0.9], [-0.22, 1.12], [-0.33, 0.94], [-0.44, 1.04], [-0.46, 0.5]]), 0.03, BACK, place(-0.16, -0.05));
  // the dark in it
  set.extrude(flip([[-0.38, 0.05], [0.38, 0.05], [0.4, 0.62], [0.2, 0.74], [-0.1, 0.7], [-0.4, 0.8]]), 0.02, INSIDE, place(-0.1, -0.05));
  // the front, ripped down the middle nearly to the floor
  set.extrude(flip([[-0.45, 0], [0.02, 0], [-0.05, 0.16], [0.03, 0.27], [-0.12, 0.4], [-0.06, 0.52], [-0.2, 0.62], [-0.18, 0.76], [-0.36, 0.84], [-0.5, 0.6]]), 0.035, PAPER, place(0.16, 0.03));
  set.extrude(flip([[0.02, 0], [0.46, 0], [0.5, 0.34], [0.42, 0.52], [0.3, 0.44], [0.24, 0.56], [0.12, 0.36], [0.15, 0.24], [0.03, 0.14]]), 0.035, PAPER, place(0.2, -0.12));
  // a flap turned over, and the bottom that gave in
  set.extrude(flip([[0.14, 0.5], [0.5, 0.5], [0.44, 0.24], [0.34, 0.3], [0.26, 0.16], [0.18, 0.28]]), 0.03, FOLD, place(0.27, -0.16));
  set.slab(0.96 * s, 0.14 * s, 0.44 * s, 0.06 * s, FOLD, { x: at.x, y: at.y + 0.07 * s, z: at.z + 0.02 });
  starMark(set, 0.2 * s, MARK, { x: at.x - 0.27 * way * s, y: at.y + 0.36 * s, z: at.z + 0.21 * s }, 0.3);
  scraps(set, at, s, way);
}

/** One pressed flat on the floor, its mouth torn wide. */
export function flatSack(set: Builder, at: At, s: number, way = 1) {
  const lying = (y: number, turn: number) => ({ x: at.x, y: at.y + y, z: at.z, s, rx: -Math.PI / 2 + 0.05, rz: turn });
  const flip = (points: number[][]) => poly(points.map(([x, y]) => [x * way, y]));
  set.extrude(flip([[-0.62, -0.38], [0.3, -0.42], [0.44, -0.3], [0.36, -0.18], [0.56, -0.08], [0.4, 0.04], [0.6, 0.16], [0.42, 0.26], [0.5, 0.4], [-0.56, 0.42], [-0.5, 0.05]]), 0.03, BACK, lying(0.02, 0.06));
  set.extrude(flip([[-0.6, -0.34], [0.05, -0.38], [0.14, -0.22], [0, -0.1], [0.16, 0.02], [-0.02, 0.14], [0.1, 0.3], [-0.52, 0.38], [-0.46, 0.04]]), 0.05, PAPER, lying(0.09, 0.02));
  set.slab(0.3 * s, 0.1 * s, 0.66 * s, 0.05 * s, FOLD, { x: at.x - 0.48 * way * s, y: at.y + 0.1, z: at.z, rz: 0.12 * way });
  starMark(set, 0.15 * s, MARK, { x: at.x - 0.24 * way * s, y: at.y + 0.17, z: at.z + 0.02, rx: -Math.PI / 2 + 0.05 }, 0.8);
  scraps(set, at, s, way);
}

/** Bits of the paper around it, and nothing else: not a crumb. */
function scraps(set: Builder, at: At, s: number, way: number) {
  for (const [dx, dz, turn, k] of [[0.72, 0.3, 0.6, 1], [0.95, 0.05, 2.1, 0.7], [-0.7, 0.42, 1.2, 0.8]]) {
    set.extrude(poly([[-0.1, -0.05], [0.04, -0.09], [0.12, 0.02], [0.02, 0.09], [-0.06, 0.04]]), 0.012, dx > 0.8 ? FOLD : PAPER, { x: at.x + dx * way * s, y: at.y + 0.02, z: at.z + dz * s, s: s * k, rx: -Math.PI / 2 + 0.12, rz: turn });
  }
}
