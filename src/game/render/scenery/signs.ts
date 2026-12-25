import * as THREE from "three";
import type { Extra } from "../../core/types";
import type { Paint } from "../builder";
import { extrasOf } from "../cast";
import type { Glow } from "./fuse-room";
import { KEEPSAKES } from "./keepsakes";
import { room } from "./room";
import { flatSack, tornSack } from "./sacks";
import type { Stage } from "./shared";

const PLATE: Paint = { color: "#5a5f5e", shine: 0.4, wear: 0.9 };
const DENT: Paint = { color: "#15181a", wear: 0.5 };
const FUR: Paint = { color: "#D97757", glow: 0.22, wear: 0.1 };
const Z = -3.6;
const LAMP_Z = -1.7;

const BOWL: Paint = { color: "#a08a76", shine: 0.5, wear: 0.6 };
const WALL: Paint = { color: "#b3a690", shine: 0.3, wear: 0.8 };
const CHINA: Paint = { color: "#d9d2c4", shine: 0.6, wear: 0.3 };
const SLATE: Paint = { color: "#23282a", wear: 0.6 };
const CHALK: Paint = { color: "#d8d4c8", glow: 0.3, wear: 0.3 };
const ORANGE: Paint = { color: "#e08a63", glow: 0.45, wear: 0.2 };
const RED: Paint = { color: "#d2453a", glow: 0.45, wear: 0.2 };
const BULB: Paint = { color: "#ffc37a", glow: 1.5 };

type Trace = Extra & { kind: keyof typeof DRAW };
type Draw = (stage: Stage, e: Extra) => void;

/** Two dents the size of his fist in a sheet of metal; `y` is the floor under it. */
const punch: Draw = ({ near, rnd }, e) => {
  near.slab(2.1, 1.7, 0.16, 0.08, PLATE, { x: e.x, y: e.y + 1.35, z: Z, rz: 0.03 });
  for (const [dx, dy, r] of [[-0.35, 0.18, 0.34], [0.5, -0.22, 0.27]]) {
    const x = e.x + dx, y = e.y + 1.35 + dy;
    near.add(new THREE.CircleGeometry(r, 9), DENT, { x, y, z: Z + 0.1, rz: rnd.range(0, 1) });
    near.add(new THREE.TorusGeometry(r, 0.045, 5, 11), { color: "#8b8f8a", shine: 0.6, wear: 0.4 }, { x, y, z: Z + 0.1 });
    // cracks, each its own length
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rnd.range(-0.3, 0.3), l = rnd.range(0.15, 0.4);
      near.slab(l, 0.035, 0.03, 0.01, DENT, { x: x + Math.cos(a) * (r + l / 2), y: y + Math.sin(a) * (r + l / 2), z: Z + 0.1, rz: a });
    }
  }
};

/** A tuft of him; `droop` spreads it downwards from a nail, otherwise all round. */
function tuft({ near, rnd }: Stage, x: number, y: number, z: number, many: number, from: number, to: number) {
  for (let i = 0; i < many; i++) {
    const a = rnd.range(from, to), l = rnd.range(0.2, 0.46);
    near.cylinder(0.024, l, FUR, { x: x + Math.cos(a) * l * 0.5, y: y + Math.sin(a) * l * 0.5, z: z + rnd.range(-0.05, 0.08), rz: a - Math.PI / 2 }, 0.003, 4);
  }
}

const fur: Draw = (stage, e) => {
  const { near } = stage;
  near.cylinder(0.025, 0.3, DENT, { x: e.x, y: e.y + 1.4, z: Z + 0.75, rx: Math.PI / 2 });
  near.slab(0.16, 1.8, 0.12, 0.03, PLATE, { x: e.x, y: e.y + 0.9, z: Z + 0.55 });
  tuft(stage, e.x, e.y + 1.4, Z + 0.82, 44, -2.6, -0.5);
};

/** Where he used to sleep: a nook with a round hollow just his size, and nobody in it. */
const niche: Draw = (stage, e) => {
  const { near } = stage, r = 0.92, foot = e.y;
  near.slab(3.2, 2.9, 0.3, 0.2, WALL, { x: e.x, y: foot + 1.45, z: Z + 0.1 });
  near.add(new THREE.CircleGeometry(r, 32), DENT, { x: e.x, y: foot + 1.05, z: Z + 0.27 });
  near.add(new THREE.TorusGeometry(r, 0.09, 8, 36), { color: "#80786c", shine: 0.4, wear: 0.8 }, { x: e.x, y: foot + 1.05, z: Z + 0.28 });
  near.slab(1.9, 0.26, 0.9, 0.13, { color: "#7a5a48", wear: 0.5 }, { x: e.x, y: foot + 0.13, z: Z + 0.75 });
  for (const dx of [-0.6, -0.15, 0.5]) tuft(stage, e.x + dx, foot + 0.27, Z + 1.1, 9, 0.2, 2.9);
};

/** A small light he left on, low, for whoever is afraid of the dark. */
const lamp: Draw = ({ near, section }, e) => {
  near.cylinder(0.17, 0.08, DENT, { x: e.x, y: e.y + 0.04, z: LAMP_Z });
  // on the way home they wait for him with the light out (render/keepsakes.ts)
  if (section.id !== "homeward") near.add(new THREE.SphereGeometry(0.13, 14, 10), BULB, { x: e.x, y: e.y + 0.22, z: LAMP_Z });
  // patched together: a wire cage bent by hand
  for (const ry of [0, Math.PI / 2]) near.add(new THREE.TorusGeometry(0.2, 0.012, 4, 18), PLATE, { x: e.x, y: e.y + 0.22, z: LAMP_Z, ry });
};

const bowl: Draw = ({ near, rnd }, e) => {
  near.add(new THREE.LatheGeometry([[0.02, 0], [0.32, 0], [0.4, 0.24], [0.36, 0.24], [0.26, 0.05], [0.02, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 26), BOWL, { x: e.x, y: e.y, z: -2.1 });
  // small paws left through the dust, going away from it
  for (let i = 0; i < 5; i++) near.cylinder(0.05, 0.012, DENT, { x: e.x + 0.6 + i * 0.26, y: e.y + 0.008, z: -2.1 + (i % 2 ? 0.1 : -0.1) + rnd.range(-0.03, 0.03) }, 0.05, 8);
};

/** A corner of the page's switch, white in the dark, with some of him caught in the break; and the scratch it left. */
const shard: Draw = (stage, e) => {
  const { near } = stage, z = -1.75, turn = (e.count ?? 1) * 1.9;
  const corner = new THREE.Shape([[-0.5, -0.36], [-0.38, -0.48], [0.42, -0.48], [0.3, -0.2], [0.44, 0.02], [0.12, 0.1], [0, 0.42], [-0.22, 0.3], [-0.5, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)));
  near.extrude(corner, 0.1, CHINA, { x: e.x, y: e.y + 0.42, z, rx: -0.35, rz: turn, s: 1.15 });
  near.cylinder(0.07, 0.03, PLATE, { x: e.x - 0.1, y: e.y + 0.42, z: z + 0.16, rx: Math.PI / 2 - 0.35 }, 0.07, 12);
  tuft(stage, e.x + 0.22, e.y + 0.5, z + 0.12, 16, -0.6, 1.9);
  for (const dz of [0, 0.12, 0.2]) near.slab(1.5 - dz * 3, 0.012, 0.025, 0.005, WALL, { x: e.x - 1.35 + dz, y: e.y + 0.012, z: z + 0.1 + dz });
};

const sack: Draw = ({ near }, e) => {
  if (e.count === 2) flatSack(near, { x: e.x, y: e.y, z: -1.7 }, 1.2);
  else tornSack(near, { x: e.x, y: e.y, z: -2.2 }, 1.35, 1);
};

/** On a board he stood up: himself, then somebody small and red far off, then the two of them, touching. */
const drawing: Draw = ({ near, rnd }, e) => {
  const z = -3.1, y = e.y + 1.55, which = e.count ?? 1;
  near.slab(3.1, 2.1, 0.12, 0.06, SLATE, { x: e.x, y, z, rz: 0.025 });
  for (const dx of [-1.1, 1.1]) near.slab(0.13, 2.7, 0.1, 0.03, { color: "#5d3d27", wear: 0.8 }, { x: e.x + dx, y: e.y + 1.3, z: z - 0.12, rz: dx * -0.04 });
  /** A ball in chalk: gone round twice, by a hand that shakes. */
  const ball = (x: number, r: number, paint: Paint, glad: boolean) => {
    for (const [k, o] of [[1, 0], [0.94, 0.03]]) near.add(new THREE.TorusGeometry(r * k, 0.022, 4, 30, Math.PI * 1.94), paint, { x: e.x + x + o, y: y - 0.62 + r + o, z: z + 0.09, rz: rnd.range(0, 6) });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rnd.range(-0.1, 0.1);
      near.slab(0.1, 0.02, 0.02, 0.005, paint, { x: e.x + x + Math.cos(a) * (r + 0.05), y: y - 0.62 + r + Math.sin(a) * (r + 0.05), z: z + 0.09, rz: a });
    }
    for (const side of [-1, 1]) {
      const at = { x: e.x + x + side * r * 0.32, y: y - 0.6 + r * 1.1, z: z + 0.09 };
      if (glad) near.add(new THREE.TorusGeometry(r * 0.15, 0.02, 4, 12, Math.PI), CHALK, at);
      else near.slab(0.05, r * 0.3, 0.02, 0.02, CHALK, at);
    }
  };
  near.slab(2.6, 0.025, 0.02, 0.005, CHALK, { x: e.x, y: y - 0.66, z: z + 0.09, rz: 0.02 });
  if (which === 1) ball(0.55, 0.52, ORANGE, false);
  else if (which === 2) {
    ball(0.8, 0.52, ORANGE, false);
    ball(-1.05, 0.2, RED, false);
  } else {
    ball(0.42, 0.52, ORANGE, true);
    ball(-0.42, 0.29, RED, true);
    // and a lamp over them
    near.add(new THREE.CircleGeometry(0.1, 12), BULB, { x: e.x - 0.05, y: y + 0.72, z: z + 0.09 });
    for (let i = 0; i < 7; i++) near.slab(0.12, 0.02, 0.02, 0.005, CHALK, { x: e.x - 0.05 + Math.cos(i * 0.9) * 0.22, y: y + 0.72 + Math.sin(i * 0.9) * 0.22, z: z + 0.09, rz: i * 0.9 });
  }
};

const DRAW = { "punch-mark": punch, "fur-scrap": fur, niche, room, lamp, bowl, shard, sack, drawing, ...KEEPSAKES };

/** What Bobby left on his way: first the anger, then who he looks after. Returns the lights. */
export function bobbySigns(stage: Stage): Glow[] {
  const glows: Glow[] = [];
  for (const e of extrasOf(stage.level, ...(Object.keys(DRAW) as Trace["kind"][]))) {
    if (e.x < stage.section.fromX || e.x >= stage.section.toX) continue;
    DRAW[e.kind](stage, e);
    if (e.kind === "lamp" && stage.section.id !== "homeward") glows.push({ x: e.x, y: e.y + 0.3, z: LAMP_Z + 0.3 });
  }
  return glows;
}
