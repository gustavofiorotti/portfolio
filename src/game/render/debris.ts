import * as THREE from "three";
import type { LevelData } from "../core/types";

const GRAVITY = 17;
/** This far under where it broke it is out of the picture, and no longer drawn. */
const LOST = 16;

/** One piece of something that broke. `wait`: seconds after the blow until it lets go. */
export type Piece = { mesh: THREE.Mesh; home: THREE.Vector3; speed: THREE.Vector3; spin: THREE.Vector3; wait: number };
type Flying = Piece & { v: THREE.Vector3; rests: boolean };

/** The highest floor under a point, or none. */
export function floorUnder(level: Pick<LevelData, "solids">, x: number, y: number): number {
  let top = -Infinity;
  for (const s of level.solids) if (x > s.x && x < s.x + s.w && s.y + s.h <= y) top = Math.max(top, s.y + s.h);
  return top;
}

/** Pieces that leave from where they were, tumble, hit the floor under them and stay there. */
export class Debris {
  /** Seconds since it broke; null: whole, or broken before anyone was here to see it. */
  private t: number | null = null;
  private pieces: Flying[] = [];
  private from = 0;

  constructor(private readonly group: THREE.Group, private readonly level: Pick<LevelData, "solids">) {
    group.visible = false;
  }

  /** `y`: how high it was when it broke. */
  launch(pieces: Piece[], y: number) {
    this.t = 0;
    this.from = y;
    this.pieces = pieces.map((p) => ({ ...p, v: p.speed.clone(), rests: false }));
    for (const { mesh, home } of pieces) {
      mesh.position.copy(home);
      mesh.visible = true;
    }
    this.group.visible = true;
  }

  clear() {
    this.t = null;
    this.group.visible = false;
  }

  /** `hit`: told of each piece that touches the floor hard. */
  move(dt: number, hit?: (p: Piece) => void) {
    if (this.t === null) return;
    this.t += dt;
    for (const s of this.pieces) {
      if (this.t <= s.wait || s.rests || !s.mesh.visible) continue;
      const { position: p, rotation: r } = s.mesh;
      const { v } = s;
      const before = p.y;
      v.y -= GRAVITY * dt;
      p.addScaledVector(v, dt);
      r.set(r.x + s.spin.x * dt, r.y + s.spin.y * dt, r.z + s.spin.z * dt);
      const floor = v.y < 0 ? floorUnder(this.level, p.x, before) + 0.05 : -Infinity;
      if (p.y < floor) {
        p.y = floor;
        if (v.y < -2.2) {
          hit?.(s);
          v.set(v.x * 0.55, v.y * -0.2, v.z * 0.55);
        } else {
          // lies down flat, on whichever side it was coming to
          r.x = Math.round(r.x / Math.PI) * Math.PI + s.spin.x * 0.012;
          r.z = Math.round(r.z / Math.PI) * Math.PI + s.spin.z * 0.012;
          s.rests = true;
        }
      } else if (p.y < this.from - LOST) s.mesh.visible = false;
    }
  }
}
