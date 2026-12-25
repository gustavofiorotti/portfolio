import * as THREE from "three";
import type { GameView, LevelData, Theme, Veil } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { random, type Random } from "./random";
import { baseOf, ceilingOf } from "./scenery";
import { massOf } from "./scenery/ground";
import { ease } from "./spring";
import { worldMaterial } from "./world-material";

const CLOTH: Record<Theme, string[]> = {
  "under-page": ["#74858a", "#66767b", "#7f9094"],
  "card-depot": ["#8d8c80", "#7a7b73", "#98948a"],
  "fuse-room": ["#8b867c", "#7b776f", "#96918a"],
  "glass-hall": ["#5f8e94", "#4f7a80", "#6f9ca0"],
  "bobby-corner": ["#6d4a33", "#5c3e2b", "#7a553c"],
};
const ROPE: Paint = { color: "#23272a", wear: 0.5, shine: 0.4 };

/** Old cards of the site hung close together, like the ones behind, only nearer: a side way passes behind them. */
function hung(b: Builder, v: Veil, theme: Theme, ceiling: number, rnd: Random) {
  const cols = Math.max(1, Math.round(v.w / 2.7)), rows = Math.max(1, Math.round(v.h / 2.5));
  const w = v.w / cols, h = v.h / rows;
  for (let i = 0; i < cols; i++) {
    const x = v.x + w * (i + 0.5);
    for (let j = 0; j < rows; j++) {
      const y = v.y + h * (j + 0.5) + rnd.range(-0.12, 0.12);
      const [cw, ch] = [w * rnd.range(1.1, 1.24), h * rnd.range(1.1, 1.22)];
      const z = 1.55 + ((i + j) % 2) * 0.2 + rnd.range(0, 0.06), rz = rnd.range(-0.12, 0.12);
      const paint: Paint = { color: rnd.pick(CLOTH[theme]), wear: 0.85, glow: 0.07 };
      b.slab(cw, ch, 0.1, 0.18, paint, { x, y, z, rz });
      // the ghost of what was on it
      const ink: Paint = { color: "#4a4f50", wear: 0.8, glow: 0.05 };
      b.slab(cw * 0.76, ch * 0.42, 0.02, 0.08, ink, { x, y: y + ch * 0.18, z: z + 0.055, rz });
      for (const [dy, long] of [[-0.14, 0.7], [-0.25, 0.5]]) b.slab(cw * long, ch * 0.045, 0.02, 0.02, ink, { x: x - (cw * (0.76 - long)) / 2, y: y + ch * dy, z: z + 0.055, rz });
      if (j === rows - 1) for (const d of [-cw * 0.32, cw * 0.32]) b.cable([x + d, y + ch * 0.48, z], [x + d, ceiling, z], 0, 0.035, ROPE, 2);
    }
  }
}

/**
 * What hides a side way. Between two pieces of ground it is more of the same ground, black; in the
 * open, cards on their cables. Nothing on it says so: whoever pushes on finds there is room behind.
 */
export class Veils {
  readonly group = new THREE.Group();
  private readonly items;
  constructor(level: LevelData, air: AirUniforms, light = false) {
    this.items = level.veils.map((v, n) => {
      const rnd = random(700 + n * 29);
      const b = new Builder(0, light ? "near" : "full");
      const x = v.x + v.w / 2;
      const section = level.sections.find((s) => x < s.toX) ?? level.sections[level.sections.length - 1];
      const buried = level.solids.some((s) => s.kind === "ground" && s.y + s.h > v.y + v.h * 0.5 && Math.min(Math.abs(s.x - v.x - v.w), Math.abs(s.x + s.w - v.x)) < 0.6);
      if (buried) b.earth(v.x - 0.05, v.y, 1.86, v.w + 0.1, v.h - 0.1, 0.72, massOf(section.theme));
      else hung(b, v, section.theme, baseOf(level, section) + ceilingOf(level, section) - 1, rnd);
      const material = worldMaterial({ ...air, uGone: { value: 0 } } as AirUniforms, 1, true);
      const mesh = new THREE.Mesh(b.build(), material);
      this.group.add(mesh);
      return { mesh, material };
    });
  }
  draw(next: GameView, cut: boolean, dt: number) {
    this.items.forEach((it, i) => {
      const u = it.material.uniforms.uGone;
      const open = next.veils[i]?.open ? 1 : 0;
      u.value = cut ? open : ease(u.value, open, open ? 7 : 4, dt);
      it.mesh.visible = u.value < 0.985;
    });
  }
  dispose() {
    for (const it of this.items) {
      it.mesh.geometry.dispose();
      it.material.dispose();
    }
  }
}
