import * as THREE from "three";
import type { LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { litBulb } from "./bulb";
import { extrasOf } from "./cast";
import type { Character } from "./character";
import { blink, moveFace, newFace } from "./face";
import { glimpseAt, WALK_Z, walkOf } from "./glimpse";
import { halo } from "./props";

/** Where he holds it, from his feet, and how big: like on the page, about half of him. */
const HELD = { x: 0.74, y: 0.62, z: 0.42 };
const SIZE = 0.58;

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
  private readonly grip = new THREE.Vector3();
  /** Seconds since he saw Gufi, or -1. */
  private since = -1;

  constructor(level: LevelData, private readonly bobby: Character, private readonly hands: THREE.Object3D[], air: AirUniforms) {
    this.spot = extrasOf(level, "bobby-far")[0];
    this.bulb = litBulb(air);
    this.bulb.scale.setScalar(SIZE);
    this.glow = halo(air, "#ffb765", 2.6);
    // round the glass, and behind it: the glow is not a fog over the bulb
    this.glow.position.set(0, 0.36, -0.3);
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
    // in his hand, held up before him whichever way he is turned, and swinging as he runs
    this.group.visible = true;
    const swing = Math.sin(time * 9) * (p.x > 0 ? 1 : 0.1);
    this.group.position.set(at.x + p.x + HELD.x, at.y + HELD.y + p.hop * 1.25 + swing * 0.07, WALK_Z + HELD.z);
    this.group.rotation.z = -0.08 - p.lean * 0.6 + swing * 0.12;
    bobby.group.updateWorldMatrix(true, true);
    // the hand on that side of him: the other one with his back to us
    this.hands[Math.cos(p.yaw) < 0 ? 0 : 1].position.copy(bobby.body.worldToLocal(this.grip.copy(this.group.position)));
    this.lamp.position.copy(this.group.position).setZ(WALK_Z + 1.4);
    this.lamp.position.y += 0.35;
    this.lamp.power = 1.1;
  }

  dispose() {
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }
}
