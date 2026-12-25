import * as THREE from "three";
import type { Extra } from "../../core/types";
import type { Paint } from "../builder";
import { starMark } from "../props";
import type { Stage } from "./shared";

/**
 * Bobby's room, the one of the page that does not exist (components/not-found): the same lamp, rug,
 * pouf, bowl, bag and pictures, with the light out and nobody in it.
 */
/** A little of its own light in everything: it was the one white room of the site. */
const PLASTER: Paint = { color: "#d6cfc1", glow: 0.13, wear: 0.8 };
const SKIRT: Paint = { color: "#c4beb2", glow: 0.16, shine: 0.2, wear: 0.7 };
const CORE: Paint = { color: "#5d5750", wear: 1 };
const HOLE: Paint = { color: "#0d0c0b", wear: 0.2 };
const YELLOW: Paint = { color: "#c79a2c", glow: 0.2, shine: 0.5, wear: 0.5 };
const CORD: Paint = { color: "#1a1715", wear: 0.3 };
const OAT: Paint = { color: "#b9ab94", glow: 0.16, wear: 0.5 };
const SEAM: Paint = { color: "#87795f", wear: 0.4 };
const RUG: Paint = { color: "#aaa499", glow: 0.08, wear: 0.9 };
const WOOL = ["#c79a2c", "#aaa499", "#3f8db0", "#aaa499"];
const CLAY: Paint = { color: "#c9bfae", glow: 0.14, shine: 0.7, wear: 0.4 };
const KRAFT: Paint = { color: "#9a5636", glow: 0.12, wear: 0.8 };
const LABEL: Paint = { color: "#c9c0b2", glow: 0.12, wear: 0.6 };
const FRAME: Paint = { color: "#d2cec4", glow: 0.2, shine: 0.3, wear: 0.5 };
const MAT: Paint = { color: "#8f9a9c", glow: 0.12, wear: 0.4 };
const BOBBY: Paint = { color: "#b8643f", glow: 0.25, wear: 0.3 };
const GUFI: Paint = { color: "#a02a22", glow: 0.25, wear: 0.3 };
const EYE: Paint = { color: "#e9e4da", glow: 0.4, wear: 0 };

/** Half its width, and where its back wall stands. */
export const ROOM_HALF = 5.2;
const BACK = -4.9;

/** The two of them, drawn as they are on the page: two balls of fur with their eyes. */
function picture({ near }: Stage, x: number, y: number, w: number, tilt: number, who: [dx: number, dy: number, r: number, paint: Paint][]) {
  const z = BACK + 0.3, c = Math.cos(tilt), s = Math.sin(tilt);
  const put = (dx: number, dy: number, dz: number) => ({ x: x + dx * c - dy * s, y: y + dx * s + dy * c, z: z + dz, rz: tilt });
  near.slab(w, w * 0.82, 0.1, 0.04, FRAME, put(0, 0, 0)).slab(w * 0.84, w * 0.66, 0.04, 0.02, MAT, put(0, 0, 0.05));
  for (const [dx, dy, r, paint] of who) {
    near.add(new THREE.CircleGeometry(r * w, 24), paint, put(dx * w, dy * w, 0.085 + dx * 0.004));
    for (const e of [-0.3, 0.3]) near.slab(r * w * 0.2, r * w * 0.36, 0.01, r * w * 0.09, EYE, put((dx + e * r) * w, (dy + r * 0.12) * w, 0.1));
  }
}

/** `e` is the middle of its floor. */
export function room(stage: Stage, e: Extra) {
  const { near, ceiling } = stage;
  const { x, y } = e;
  const left = x - ROOM_HALF;

  // the back wall, broken off along the top, with what the plaster held on to behind it
  const broken = (by: number) => {
    const line = [[0, 3.3], [0.8, 3.6], [1.2, 4.9], [2.3, 5.2], [2.8, 5.9], [4.6, 6.2], [5.2, 5.7], [7.3, 5.4], [7.7, 4.3], [9, 4.1], [9.6, 3.1], [ROOM_HALF * 2, 2.6]];
    return new THREE.Shape([[0, 0], ...line.map(([a, b]) => [a, b + by]), [ROOM_HALF * 2, 0]].map(([a, b]) => new THREE.Vector2(a, b)));
  };
  near.extrude(broken(0), 0.2, PLASTER, { x: left, y, z: BACK }).extrude(broken(0.22), 0.16, CORE, { x: left + 0.05, y, z: BACK - 0.2 });
  near.block(left, y, BACK + 0.2, ROOM_HALF * 2, 0.22, 0.12, SKIRT);
  for (const side of [-1, 1]) {
    near.block(x + side * ROOM_HALF - 0.12, y, BACK + 1.1, 0.24, side < 0 ? 3.4 : 2.7, 2.2, PLASTER);
    near.block(x + side * ROOM_HALF - 0.12, y, BACK + 2.5, 0.24, 1.1, 0.6, CORE);
  }

  // the wire goes out through the wall, where a switch used to be
  const hole = { x: x + 3.5, y: y + 1.55 };
  const torn = [[-0.34, -0.2], [-0.1, -0.36], [0.2, -0.28], [0.36, -0.02], [0.24, 0.3], [0.02, 0.24], [-0.2, 0.42], [-0.3, 0.12]].map(([a, b]) => new THREE.Vector2(a, b));
  near.add(new THREE.ShapeGeometry(new THREE.Shape(torn)), HOLE, { ...hole, z: BACK + 0.17 });
  for (const [a, l] of [[1.9, 0.7], [0.5, 0.34], [-1.2, 0.45]]) near.slab(l, 0.03, 0.02, 0.01, CORE, { x: hole.x + Math.cos(a) * (0.32 + l / 2), y: hole.y + Math.sin(a) * (0.32 + l / 2), z: BACK + 0.17, rz: a });
  near.cable([hole.x, hole.y, BACK + 0.1], [hole.x - 0.5, y + 0.06, BACK + 1.2], -0.15, 0.05, { color: "#5a3520", wear: 0.5 }, 12);
  near.cable([hole.x - 0.5, y + 0.06, BACK + 1.2], [x + ROOM_HALF + 1.6, y + 0.06, BACK + 2.9], 0, 0.05, { color: "#5a3520", wear: 0.5 }, 10);

  picture(stage, x - 3.2, y + 2.6, 2, 0.02, [[0.12, -0.05, 0.23, BOBBY], [-0.23, -0.15, 0.13, GUFI]]);
  picture(stage, x + 1.35, y + 3.5, 1.7, -0.2, [[0, -0.1, 0.2, BOBBY], [0.02, 0.17, 0.11, GUFI]]);

  // the lamp over his place, out
  const lamp = { x: x - 0.5, y: y + 4, z: -3 };
  near.cable([lamp.x, lamp.y + 0.3, lamp.z], [lamp.x, y + ceiling, lamp.z], 0, 0.025, CORD, 2);
  near.cylinder(0.85, 0.72, YELLOW, { ...lamp }, 0.16, 32).cylinder(0.78, 0.03, HOLE, { ...lamp, y: lamp.y - 0.36 }, 0.78, 28);
  near.add(new THREE.SphereGeometry(0.15, 14, 10), { color: "#3a3430", shine: 0.6, wear: 0 }, { ...lamp, y: lamp.y - 0.42 });

  // the pouf on its rug, sunk in the middle by somebody heavy
  const bed = { x: x - 0.5, y, z: -2.3 };
  near.add(new THREE.CylinderGeometry(2.1, 2.1, 0.04, 40).scale(1, 1, 0.62), RUG, { ...bed, y: y + 0.02 });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    near.add(new THREE.SphereGeometry(0.085, 8, 6), { color: WOOL[i % 4], glow: 0.14, wear: 0.8 }, { x: bed.x + Math.cos(a) * 2.1, y: y + 0.07, z: bed.z + Math.sin(a) * 2.1 * 0.62 });
  }
  const nest = [[0, 0.13], [0.35, 0.14], [0.62, 0.22], [0.86, 0.44], [1, 0.52], [1.13, 0.48], [1.22, 0.34], [1.24, 0.2], [1.16, 0.04], [0.8, 0]].map(([r, h]) => new THREE.Vector2(r, h));
  // the lip gave way where he got up
  const cushion = new THREE.LatheGeometry(nest.reverse(), 44);
  const at = cushion.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i)), front = Math.max(0, Math.cos(a - 1.1)) ** 3;
    at.setY(i, at.getY(i) * (1 - 0.5 * front));
  }
  cushion.scale(1.22, 1.75, 0.8).computeVertexNormals();
  cushion.userData.keep = true;
  near.add(cushion, OAT, { ...bed, y: y + 0.04 });
  const seam = new THREE.TorusGeometry(1.235, 0.018, 6, 44).rotateX(Math.PI / 2).scale(1.22, 1, 0.8);
  seam.userData.keep = true;
  near.add(seam, SEAM, { ...bed, y: y + 0.36 });

  // the bowl, licked clean, and the bag with nothing left to stand on
  near.add(new THREE.LatheGeometry([[0.02, 0], [0.32, 0], [0.43, 0.25], [0.38, 0.25], [0.26, 0.06], [0.02, 0.05]].map(([r, h]) => new THREE.Vector2(r, h)), 28), CLAY, { x: x + 1.75, y, z: -1.9 });
  const bag = { x: x + 2.9, z: -3.3 };
  near.slab(1.15, 0.72, 0.55, 0.2, KRAFT, { x: bag.x, y: y + 0.34, z: bag.z, rz: 0.06 }).slab(0.95, 0.5, 0.2, 0.1, KRAFT, { x: bag.x + 0.18, y: y + 0.8, z: bag.z - 0.02, rz: -0.55 });
  near.slab(0.7, 0.42, 0.04, 0.04, LABEL, { x: bag.x, y: y + 0.36, z: bag.z + 0.3, rz: 0.06 });
  starMark(near, 0.13, { color: "#a04a30", wear: 0.4 }, { x: bag.x, y: y + 0.36, z: bag.z + 0.34 }, 0.06);
}
