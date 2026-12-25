import * as THREE from "three";
import type { Builder, Paint } from "../builder";
import { solidsOf } from "./ground";
import { random } from "../random";
import { ACT_BACKS, tower } from "./acts";
import { panelled, TALL } from "./panels";
import { hangs, type Stage } from "./shared";
import { wires } from "./under-page";

const BRASS: Paint = { color: "#6a5638", shine: 0.9, wear: 0.8 };
const PORCELAIN: Paint = { color: "#8b867c", shine: 0.4, wear: 0.9 };
const STEEL: Paint = { color: "#2b2a2f", shine: 0.5, wear: 0.7 };
const DARK: Paint = { color: "#151417", wear: 0.5 };
const EMBER: Paint = { color: "#ff9a3c", glow: 1.9, wear: 0 };
const DEAD: Paint = { color: "#1f1a18", wear: 0.4 };

/** Where the live fuses are: index.ts puts a pulsing lamp on each. */
export type Glow = { x: number; y: number; z: number };

/** A cartridge fuse taller than Gufi: brass caps, porcelain body, a window where the wire burns. */
function fuse(set: Builder, x: number, y: number, z: number, h: number, live: boolean) {
  const r = h * 0.13;
  set.cylinder(r * 1.12, h * 0.16, BRASS, { x, y: y + h * 0.08, z });
  set.cylinder(r, h * 0.7, PORCELAIN, { x, y: y + h * 0.5, z });
  set.cylinder(r * 1.12, h * 0.16, BRASS, { x, y: y + h * 0.92, z });
  set.slab(r * 0.9, h * 0.42, 0.06, r * 0.4, DARK, { x, y: y + h * 0.5, z: z + r });
  set.slab(r * 0.16, h * 0.34, 0.05, r * 0.08, live ? EMBER : DEAD, { x, y: y + h * 0.5, z: z + r + 0.04, rz: live ? 0 : 0.12 });
}

/** A dead wall switch, like the one Bobby pulled out. */
function deadSwitch(set: Builder, x: number, y: number, z: number, s: number, tilt: number) {
  set.slab(1.1 * s, 1.7 * s, 0.14 * s, 0.14 * s, PORCELAIN, { x, y, z, rz: tilt });
  set.slab(0.5 * s, 0.9 * s, 0.16 * s, 0.05 * s, DARK, { x, y, z: z + 0.05 * s, rz: tilt });
  set.slab(0.42 * s, 0.8 * s, 0.14 * s, 0.05 * s, PORCELAIN, { x, y: y - 0.02 * s, z: z + 0.12 * s, rz: tilt, rx: 0.22 });
}

export function fuseRoom(stage: Stage): Glow[] {
  const { ceiling } = stage;
  const { near, far, section, rnd, level, floorAt } = stage;
  const { fromX, toX } = section;
  const glows: Glow[] = [];
  // its own dice: the rest of the room stays as it was
  const plates = random(Math.round(fromX) + 71);

  solidsOf(stage, (s) => {
    if (section.id === "city") return tower(near, s, plates);
    if (s.h > TALL || (s.kind === "wall" && (section.id === "menu" || section.id === "icons"))) {
      panelled(near, s, plates, hangs(level, s));
      return;
    }
    if (hangs(level, s)) {
      // a busbar platform hung from the ceiling
      near.block(s.x, s.y, -0.4, s.w, s.h - 0.04, 2.5, STEEL); // never level with its lid: the two would flicker
      near.block(s.x - 0.04, s.y + s.h - 0.07, -0.4, s.w + 0.08, 0.07, 2.6, BRASS);
      for (const x of [s.x + 0.2, s.x + s.w - 0.2]) near.cable([x, s.y + s.h, -1.3], [x, ceiling, -1.3], 0, 0.05, DARK, 2);
      return;
    }
    // breaker cabinets, a row of toggles on the front
    near.block(s.x, s.y, -0.4, s.w, s.h - 0.04, 2.6, STEEL);
    near.block(s.x - 0.03, s.y + s.h - 0.08, -0.4, s.w + 0.06, 0.08, 2.7, BRASS);
    const n = Math.max(1, Math.floor(s.w / 0.55));
    for (let i = 0; i < n; i++) {
      const x = s.x + (s.w / n) * (i + 0.5);
      near.slab(0.34, Math.min(0.6, s.h * 0.55), 0.06, 0.05, DARK, { x, y: s.y + s.h * 0.45, z: 0.92 });
      near.slab(0.12, 0.2, 0.16, 0.03, PORCELAIN, { x, y: s.y + s.h * 0.45 + (i % 3 ? -0.1 : 0.1), z: 0.99, rx: i % 3 ? 0.4 : -0.4 });
    }
  });

  const back = ACT_BACKS[section.id];
  if (back) {
    near.block(fromX, ceiling, -5, toX - fromX, 0.25, 3, STEEL);
    wires(stage, 14);
    return back(stage);
  }

  for (let x = fromX + 2, i = 0; x < toX - 1; x += rnd.range(3.4, 5), i++) {
    const y = floorAt(x);
    if (y === null || floorAt(x + 0.9) === null || floorAt(x - 0.9) === null) continue;
    const live = i % 3 === 0;
    const h = rnd.range(3.4, 5.6);
    fuse(near, x, y, -4.4, h, live);
    if (live) glows.push({ x, y: y + h * 0.5, z: -3.4 });
  }
  for (let x = fromX - 2; x < toX + 3; x += rnd.range(4.6, 6.4)) {
    const h = rnd.range(9, 13);
    fuse(far, x, -3, -13, h, false);
  }
  for (let x = fromX + 1; x < toX; x += rnd.range(6, 8.5)) deadSwitch(far, x, rnd.range(4.4, 7), -8.4, rnd.range(1.5, 2.3), rnd.range(-0.12, 0.12));
  // conduits along the back
  for (const y of [8.8, 9.4, 10.3]) far.add(new THREE.CylinderGeometry(0.14, 0.14, toX - fromX + 6, 10), STEEL, { x: (fromX + toX) / 2, y, z: -9.2, rz: Math.PI / 2 });
  for (let x = fromX - 3; x < toX + 5; x += 6.8) far.block(x, -4, -23, 1.5, 24, 1.5, STEEL);

  near.block(fromX, ceiling, -5, toX - fromX, 0.25, 3, STEEL);
  wires(stage, 14);
  return glows;
}
