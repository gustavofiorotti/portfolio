import type * as THREE from "three";

/** Seconds a thing that broke or fell takes to be whole again. */
const TIME = 0.75;

/** Something that comes back to its place: it does not pop up, it grows into it out of the haze behind. */
export class Rebirth {
  private t = TIME;

  begin() {
    this.t = 0;
  }

  /** `middle`: from the mesh's own corner to its center. Goes after the mesh has been placed. */
  apply(mesh: THREE.Object3D, middle: { x: number; y: number }, dt: number, still: boolean) {
    this.t = Math.min(TIME, this.t + dt);
    const k = still ? 1 : this.t / TIME;
    const left = (1 - k) ** 3;
    // a touch too big just before it settles
    const s = Math.max(0.001, 1 - left + Math.sin(k * Math.PI) * 0.06);
    mesh.scale.setScalar(s);
    if (k === 1) return;
    mesh.position.x += middle.x * (1 - s);
    mesh.position.y += middle.y * (1 - s) - left * 0.35;
    mesh.position.z -= left * 1.6;
  }
}
