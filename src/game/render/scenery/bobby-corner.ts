import * as THREE from "three";
import type { Paint } from "../builder";
import { starMark } from "../props";
import { solidsOf } from "./ground";
import type { Stage } from "./shared";
import { wires } from "./under-page";

const WOOD: Paint = { color: "#6b452c", wear: 0.8, shine: 0.2 };
const CLOTH: Paint = { color: "#a9825f", wear: 0.5 };
const SEAM: Paint = { color: "#7d5a3e", wear: 0.4 };
const CLAY: Paint = { color: "#b9a08a", shine: 0.6, wear: 0.4 };
const DARK: Paint = { color: "#2a1a11", wear: 0.5 };
/** What the tokens are, everywhere else in the game: here only their print is left. */
const MARK: Paint = { color: "#d97757", glow: 0.4, wear: 0.3 };
const PAPER: Paint = { color: "#c2a27c", wear: 0.7 };
const FOLD: Paint = { color: "#a88a67", wear: 0.8 };
const FRAME: Paint = { color: "#54361f", wear: 0.6 };

/** Where things stand around Bobby, so bobby.ts and the lamp agree with the set. */
export const BOWL = { dx: -0.62, z: 1.35, h: 0.26 };
export const CUSHION_TOP = 0.3;
export const LAMP = { dx: 1.75, y: 3.5, z: -1.6 };

/** Bobby's corner: a floor cushion, an empty bowl and the only warm light of the way. */
export function bobbyCorner(stage: Stage) {
  const { ceiling } = stage;
  const { near, far, section, level, rnd } = stage;
  const { fromX, toX } = section;
  const { x: bx, y: by } = level.bobby;

  solidsOf(stage, (s) => near.slab(s.w, s.h, 2.6, 0.08, DARK, { x: s.x + s.w / 2, y: s.y + s.h / 2, z: -0.3 }));

  // cushion: squashed and sunk in the middle, the front of its rim over his feet
  const cushion = new THREE.TorusGeometry(0.78, 0.27, 16, 56).rotateX(Math.PI / 2).scale(1, 0.78, 0.9);
  cushion.userData.keep = true;
  near.add(cushion, CLOTH, { x: bx, y: by + 0.21, z: -0.05 });
  near.add(new THREE.CylinderGeometry(0.8, 0.86, 0.24, 40), CLOTH, { x: bx, y: by + 0.12, z: -0.05 });
  const seam = new THREE.TorusGeometry(1.035, 0.018, 6, 56).rotateX(Math.PI / 2).scale(1, 1, 0.9);
  seam.userData.keep = true;
  near.add(seam, SEAM, { x: bx, y: by + 0.2, z: -0.05 });

  // the bowl, empty
  const profile = [[0.02, 0.05], [0.3, 0.05], [0.4, BOWL.h], [0.44, BOWL.h], [0.36, 0], [0.02, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  near.add(new THREE.LatheGeometry(profile.reverse(), 30), CLAY, { x: bx + BOWL.dx, y: by, z: BOWL.z });

  // whose bowl it is, and what goes in it
  starMark(near, 0.1, MARK, { x: bx + BOWL.dx, y: by + 0.14, z: BOWL.z + 0.4, rx: 0.3 });
  // (one behind his way and one before it: nobody walks through them)
  // the food itself: a sack with the token on it, sagging, and another on its side with its mouth to the bowl
  const sack = bx - 2.15;
  near.slab(1.05, 1.2, 0.5, 0.2, PAPER, { x: sack, y: by + 0.6, z: -1.55, rz: 0.05 });
  near.slab(0.92, 0.3, 0.3, 0.08, FOLD, { x: sack - 0.05, y: by + 1.24, z: -1.6, rz: 0.16 });
  near.slab(0.74, 0.1, 0.34, 0.04, DARK, { x: sack - 0.07, y: by + 1.37, z: -1.58, rz: 0.16 });
  starMark(near, 0.32, MARK, { x: sack, y: by + 0.62, z: -1.28 }, 0.05);
  near.slab(1.1, 0.4, 0.7, 0.16, PAPER, { x: bx - 1.95, y: by + 0.2, z: 1.65, rz: -0.03 });
  near.slab(0.08, 0.32, 0.54, 0.03, DARK, { x: bx - 1.38, y: by + 0.18, z: 1.65 });
  starMark(near, 0.15, MARK, { x: bx - 2.02, y: by + 0.21, z: 2.02 }, 1.2);

  // standing lamp
  const lx = bx + LAMP.dx;
  near.cylinder(0.34, 0.07, DARK, { x: lx, y: by + 0.035, z: LAMP.z });
  near.cylinder(0.03, LAMP.y, DARK, { x: lx, y: by + LAMP.y / 2, z: LAMP.z });
  near.cylinder(0.56, 0.62, { color: "#ffc98a", glow: 1.25, wear: 0.3 }, { x: lx, y: by + LAMP.y, z: LAMP.z }, 0.34, 28);

  // window frames high in the haze, a shelf, boxes left by the wall
  const mid = (fromX + toX) / 2;
  for (const x of [mid - 2.6, mid + 1.4]) {
    far.block(x - 1.6, 3.4, -9, 0.2, 5.4, 0.2, FRAME).block(x + 1.4, 3.4, -9, 0.2, 5.4, 0.2, FRAME);
    far.block(x - 1.6, 3.4, -9, 3.2, 0.2, 0.2, FRAME).block(x - 1.6, 8.7, -9, 3.2, 0.2, 0.2, FRAME).block(x - 1.6, 6, -9, 3.2, 0.12, 0.14, FRAME);
    far.block(x - 0.06, 3.4, -9, 0.12, 5.4, 0.14, FRAME);
  }
  near.block(fromX + 0.8, by + 2.5, -4.7, 3.1, 0.12, 0.9, WOOD);
  for (let i = 0; i < 8; i++) near.block(fromX + 1 + i * 0.31, by + 2.62, -4.7, 0.24, rnd.range(0.55, 0.95), 0.6, { color: rnd.pick(["#7d5236", "#93704e", "#5e3c28", "#a17c58"]), wear: 0.6 });
  // bags of food, all of them empty
  for (const [dx, tilt] of [[-4.3, 0.06], [-3.5, -0.5]] as const) near.slab(0.95, 1.35, 0.36, 0.16, { color: "#8f6a49", wear: 0.8 }, { x: bx + dx, y: by + (tilt < -0.2 ? 0.45 : 0.66), z: -3.4, rz: tilt * 2.4 });
  for (let x = fromX - 2; x < toX + 14; x += 7.5) far.block(x, -4, -20, 1, 24, 1, FRAME);
  near.block(fromX, ceiling, -7, toX - fromX + 14, 0.25, 3, DARK);
  wires(stage, 3);
}
