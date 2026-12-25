import * as THREE from "three";
import type { AirUniforms } from "./air";
import { Molten } from "./molten";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { SPARK_IN, SPARK_LANDS } from "./prowl";

/** Where it falls, from the place he lands on: a step ahead of him. */
const AHEAD = 1.15;
const Z = 0.45;
const FROM = 9;
const R = 0.07;
/** It does not bounce: this long after it touches the floor it is a flat bead, half sunk in what it melted. */
const SPLASH = 0.14;
const WHITE = new THREE.Color("#fff1cf");
const RED = new THREE.Color("#d8420c");
const CRUST = new THREE.Color("#0d0706");

/** Meters over the floor, `s` seconds into the opening. */
export const emberHeight = (s: number) => (s < SPARK_LANDS ? FROM * (1 - Math.max(0, (s - SPARK_IN) / (SPARK_LANDS - SPARK_IN)) ** 2) : 0);

/**
 * The spark he goes after in the opening: it falls into the dark place first, melts into the floor
 * and sticks there, no bigger than a drop, and the floor it lights is the first thing one sees of the
 * game. It cools as the light of the place comes back, and stays: a crust.
 */
export class Ember {
  readonly group = new THREE.Group();
  readonly lamp = { position: new THREE.Vector3(), power: 0 };
  private readonly dot;
  private readonly tail;
  private readonly pool;
  private s = -1;
  private hit = false;
  private floor = 0;

  constructor(air: AirUniforms) {
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshBasicMaterial());
    this.tail = halo(air, "#ffb765", 1);
    this.pool = new Molten(air);
    this.group.add(this.dot, this.tail, this.pool.mesh);
    this.group.visible = false;
  }

  /** `seconds`: into the opening, or null once it is over. `light`: how much of the place's own is back. */
  draw(seconds: number | null, at: { x: number; y: number }, light: number, time: number, dt: number, puffs: Puffs) {
    if (seconds !== null) {
      if (seconds < this.s || this.s < 0) this.hit = false;
      this.s = seconds;
      // the floor it falls on: he may jump, it stays
      this.floor = at.y;
      this.lamp.position.set(at.x + AHEAD, at.y, Z);
    } else if (this.s >= 0) this.s += dt;
    const left = 1 - THREE.MathUtils.smoothstep(light, 0.3, 0.95);
    this.group.visible = this.s >= SPARK_IN;
    this.lamp.power = 0;
    if (!this.group.visible) return;
    const { x } = this.lamp.position;
    const since = this.s - SPARK_LANDS;
    const falling = since < 0;
    if (!falling && !this.hit) {
      this.hit = true;
      puffs.sparks(time, x, this.floor + 0.06, 14, 1.9);
    }
    const y = this.floor + R + emberHeight(this.s);
    this.lamp.position.y = y + 0.4;
    // a drop, longer the faster it falls; on the floor it is flat at once, and gone into it
    const flat = Math.min(1, Math.max(0, since / SPLASH));
    this.dot.position.set(x, y - flat * R, Z);
    this.dot.scale.set(0.85 + flat * 0.75, falling ? 1.7 : 1 - flat * 0.62, 0.85 + flat * 0.6);
    // white, then red, then black, from the outside in: the glow is in the cracks around it to the last
    const cools = falling ? 0 : 1 - left * Math.exp(-since * 0.22);
    this.dot.material.color.lerpColors(WHITE, RED, Math.min(1, cools * 2)).lerp(CRUST, Math.max(0, cools * 2 - 1));
    this.tail.visible = falling;
    this.tail.position.set(x, y + 0.9, Z - 0.01);
    this.tail.scale.set(0.16, 1.3, 1);
    const flare = falling ? 0 : Math.exp(-since * 2.6);
    const pulse = 0.9 + Math.sin(time * 6.3) * 0.05 + Math.sin(time * 2.1) * 0.05;
    // and cools by itself too, down to a glow in the cracks
    this.pool.draw(x, this.floor, Z, since, left * (0.55 + 0.45 * Math.exp(-Math.max(0, since - 2) * 0.35) + flare * 0.5));
    this.lamp.power = (falling ? 1.6 : 2.2 + flare * 2.6) * pulse * left;
  }

  dispose() {
    for (const m of [this.dot, this.tail]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.pool.dispose();
  }
}
