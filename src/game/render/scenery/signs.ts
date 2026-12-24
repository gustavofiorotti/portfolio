import * as THREE from "three";
import type { Extra } from "../../core/types";
import type { Paint } from "../builder";
import { extrasOf } from "../cast";
import type { Glow } from "./fuse-room";
import { room } from "./room";
import type { Stage } from "./shared";

const PLATE: Paint = { color: "#5a5f5e", shine: 0.4, wear: 0.9 };
const DENT: Paint = { color: "#15181a", wear: 0.5 };
const FUR: Paint = { color: "#D97757", glow: 0.22, wear: 0.1 };
const Z = -3.6;
const LAMP_Z = -1.7;

const BOWL: Paint = { color: "#a08a76", shine: 0.5, wear: 0.6 };
const WALL: Paint = { color: "#b3a690", shine: 0.3, wear: 0.8 };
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
const lamp: Draw = ({ near }, e) => {
  near.cylinder(0.17, 0.08, DENT, { x: e.x, y: e.y + 0.04, z: LAMP_Z });
  near.add(new THREE.SphereGeometry(0.13, 14, 10), BULB, { x: e.x, y: e.y + 0.22, z: LAMP_Z });
  // patched together: a wire cage bent by hand
  for (const ry of [0, Math.PI / 2]) near.add(new THREE.TorusGeometry(0.2, 0.012, 4, 18), PLATE, { x: e.x, y: e.y + 0.22, z: LAMP_Z, ry });
};

const bowl: Draw = ({ near, rnd }, e) => {
  near.add(new THREE.LatheGeometry([[0.02, 0], [0.32, 0], [0.4, 0.24], [0.36, 0.24], [0.26, 0.05], [0.02, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 26), BOWL, { x: e.x, y: e.y, z: -2.1 });
  // small paws left through the dust, going away from it
  for (let i = 0; i < 5; i++) near.cylinder(0.05, 0.012, DENT, { x: e.x + 0.6 + i * 0.26, y: e.y + 0.008, z: -2.1 + (i % 2 ? 0.1 : -0.1) + rnd.range(-0.03, 0.03) }, 0.05, 8);
};

const DRAW = { "punch-mark": punch, "fur-scrap": fur, niche, room, lamp, bowl };

/** What Bobby left on his way: first the anger, then who he looks after. Returns the lights. */
export function bobbySigns(stage: Stage): Glow[] {
  const glows: Glow[] = [];
  for (const e of extrasOf(stage.level, ...(Object.keys(DRAW) as Trace["kind"][]))) {
    if (e.x < stage.section.fromX || e.x >= stage.section.toX) continue;
    DRAW[e.kind](stage, e);
    if (e.kind === "lamp") glows.push({ x: e.x, y: e.y + 0.3, z: LAMP_Z + 0.3 });
  }
  return glows;
}
