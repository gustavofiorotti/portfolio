import * as THREE from "three";
import type { Paint } from "../builder";
import { extrasOf } from "../cast";
import type { Stage } from "./shared";

const PLATE: Paint = { color: "#5a5f5e", shine: 0.4, wear: 0.9 };
const DENT: Paint = { color: "#15181a", wear: 0.5 };
const FUR: Paint = { color: "#D97757", glow: 0.22, wear: 0.1 };
const Z = -3.6;

/** What Bobby did on his way down, angry: dents the size of his fist, and fur left on a nail. */
export function bobbySigns({ level, section, near, rnd }: Stage) {
  for (const e of extrasOf(level, "punch-mark", "fur-scrap")) {
    if (e.x < section.fromX || e.x >= section.toX) continue;
    if (e.kind === "punch-mark") {
      near.slab(2.6, 2.3, 0.16, 0.08, PLATE, { x: e.x, y: e.y + 1.15, z: Z, rz: 0.03 });
      for (const [dx, dy, r] of [[-0.35, 1.45, 0.34], [0.5, 1.05, 0.27]]) {
        const [x, y] = [e.x + dx, e.y + dy];
        near.add(new THREE.CircleGeometry(r, 9), DENT, { x, y, z: Z + 0.1, rz: rnd.range(0, 1) });
        near.add(new THREE.TorusGeometry(r, 0.045, 5, 11), { color: "#8b8f8a", shine: 0.6, wear: 0.4 }, { x, y, z: Z + 0.1 });
        // cracks, each its own length
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + rnd.range(-0.3, 0.3), l = rnd.range(0.2, 0.55);
          near.slab(l, 0.035, 0.03, 0.01, DENT, { x: x + Math.cos(a) * (r + l / 2), y: y + Math.sin(a) * (r + l / 2), z: Z + 0.1, rz: a });
        }
      }
      continue;
    }
    near.cylinder(0.025, 0.3, DENT, { x: e.x, y: e.y + 1.5, z: Z + 0.75, rx: Math.PI / 2 });
    near.slab(0.16, 1.9, 0.12, 0.03, PLATE, { x: e.x, y: e.y + 0.95, z: Z + 0.55 });
    for (let i = 0; i < 44; i++) {
      const a = rnd.range(-2.6, -0.5), l = rnd.range(0.2, 0.46);
      near.cylinder(0.024, l, FUR, { x: e.x + Math.cos(a) * l * 0.5, y: e.y + 1.5 + Math.sin(a) * l * 0.5, z: Z + 0.82 + rnd.range(-0.05, 0.08), rz: a - Math.PI / 2 }, 0.003, 4);
    }
  }
}
