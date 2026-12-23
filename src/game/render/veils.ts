import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder } from "./builder";
import { random } from "./random";
import { ease } from "./spring";
import { worldMaterial } from "./world-material";

/**
 * What hides a side way: a heap in front of the path, as dark as the front of the ground so it
 * passes for more of it. The honest hint is at its foot, where a little light gets out from behind.
 */
export class Veils {
  readonly group = new THREE.Group();
  private readonly items;
  constructor(level: LevelData, air: AirUniforms) {
    this.items = level.veils.map((v, n) => {
      const rnd = random(700 + n * 29);
      const b = new Builder();
      const z = 1.55;
      const cols = Math.max(2, Math.round(v.w / 1.1));
      const w = v.w / cols;
      for (let i = 0; i < cols; i++) {
        let y = v.y;
        const top = v.y + v.h + rnd.range(-0.05, 0.22);
        while (y < top - 0.02) {
          const h = Math.min(top - y, rnd.range(0.5, 1.1));
          b.slab(w + 0.12, h + 0.05, rnd.range(0.4, 0.6), 0.06, { color: rnd.pick(["#23292b", "#1e2426", "#292e2e"]), wear: 0.9 }, { x: v.x + w * (i + 0.5) + rnd.range(-0.04, 0.04), y: y + h / 2, z, rz: rnd.range(-0.02, 0.02) });
          y += h;
        }
      }
      b.slab(v.w * 0.5, 0.035, 0.05, 0.015, { color: "#ffb869", glow: 0.55 }, { x: v.x + v.w * 0.5, y: v.y + 0.05, z: z + 0.32 });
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
