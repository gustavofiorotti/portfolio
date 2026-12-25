import * as THREE from "three";
import type { LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { extrasOf } from "./cast";
import type { Character } from "./character";
import { glowing } from "./circuits";
import { blink, moveFace, newFace } from "./face";
import { glimpseAt, WALK_Z, walkOf } from "./glimpse";
import { halo } from "./props";

/**
 * Bobby seen once from afar, long before the end: something orange, going away, with the lamp he
 * carries on the page. He never lets go of it: it is the last of him to be seen.
 */
export class FarBobby {
  readonly group = new THREE.Group();
  readonly lamp = { position: new THREE.Vector3(), power: 0 };
  private readonly spot;
  private readonly face = newFace();
  private readonly bulb;
  private readonly glow;
  /** Seconds since he saw Gufi, or -1. */
  private since = -1;

  constructor(level: LevelData, private readonly bobby: Character, air: AirUniforms) {
    this.spot = extrasOf(level, "bobby-far")[0];
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), glowing(air, new THREE.Color("#ffc37a")));
    this.glow = halo(air, "#ffb765", 3);
    this.group.add(this.bulb, this.glow);
    this.group.visible = false;
  }

  draw(x: number, y: number, time: number, dt: number, still: boolean) {
    this.group.visible = false;
    this.lamp.power = 0;
    const { spot, bobby } = this;
    if (!spot || still || Math.abs(x - spot.x) > 40) return;
    if (this.since >= 0 || (Math.abs(x - spot.x) < 2.5 && Math.abs(y - spot.y) < 3)) this.since = Math.max(0, this.since) + dt;
    const p = glimpseAt(this.since, time);
    if (!p.seen) return;
    const at = walkOf(spot);
    bobby.pose(at.x + p.x, at.y, p.hop, 0.96 + p.hop * 0.2, p.yaw, p.lean, p.x > 0 ? -0.4 : 0, -p.hop);
    bobby.group.position.z = WALK_Z;
    bobby.gaze.rotation.x = 0;
    moveFace(this.face, p.scared ? "scared" : "calm", dt);
    bobby.face(this.face, blink(time, 4));
    // held out before him, and swinging as he runs
    this.group.visible = true;
    this.group.position.set(at.x + p.x + 0.95, at.y + 0.62 + p.hop * 1.25 + Math.sin(time * 9) * (p.x > 0 ? 0.08 : 0.01), WALK_Z + 0.55);
    this.lamp.position.copy(this.group.position).setZ(WALK_Z + 1.4);
    this.lamp.power = 1.7;
  }

  dispose() {
    for (const m of [this.bulb, this.glow]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
