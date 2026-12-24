import * as THREE from "three";
import type { AirUniforms } from "./air";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { SPARK_IN, SPARK_LANDS } from "./prowl";

/** Where it stops, from the place he lands on: a step ahead of him. */
const AHEAD = 1.15;
const FROM = 9;
const R = 0.07;
/** After the fall: how long each bounce lasts, and how high it goes. */
const BOUNCES = [[0.36, 0.5], [0.24, 0.17], [0.14, 0.05]] as const;

/** Meters over the floor, `s` seconds into the opening. */
export function emberHeight(s: number): number {
  if (s < SPARK_LANDS) return FROM * (1 - Math.max(0, (s - SPARK_IN) / (SPARK_LANDS - SPARK_IN)) ** 2);
  let t = s - SPARK_LANDS;
  for (const [lasts, high] of BOUNCES) {
    if (t < lasts) return Math.sin((t / lasts) * Math.PI) * high;
    t -= lasts;
  }
  return 0;
}

/**
 * The spark he goes after in the opening: it falls into the dark place first, and the floor it lies
 * on is the first thing one sees of the game. It goes out as the light of the place comes back.
 */
export class Ember {
  readonly group = new THREE.Group();
  readonly lamp = { position: new THREE.Vector3(), power: 0 };
  private readonly dot;
  private readonly tail;
  private readonly glow;
  private s = -1;
  private hits = 0;

  constructor(air: AirUniforms) {
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff1cf" }));
    this.tail = halo(air, "#ffb765", 1);
    this.glow = halo(air, "#ffb765", 1.5);
    this.group.add(this.dot, this.tail, this.glow);
    this.group.visible = false;
  }

  /** `seconds`: into the opening, or null once it is over. `light`: how much of the place's own is back. */
  draw(seconds: number | null, at: { x: number; y: number }, light: number, time: number, dt: number, puffs: Puffs) {
    if (seconds !== null) {
      if (seconds < this.s) this.hits = 0;
      this.s = seconds;
      this.lamp.position.set(at.x + AHEAD, at.y, 0.5);
    } else if (this.s >= 0) this.s += dt;
    const left = 1 - THREE.MathUtils.smoothstep(light, 0.25, 0.85);
    this.group.visible = this.s >= SPARK_IN && left > 0;
    this.lamp.power = 0;
    if (!this.group.visible) return;
    const { s } = this;
    const { x } = this.lamp.position;
    const floor = this.floor(at);
    const high = emberHeight(s);
    const y = floor + R + high;
    this.lamp.position.y = y + 0.45;
    const lands = SPARK_LANDS + [0, BOUNCES[0][0], BOUNCES[0][0] + BOUNCES[1][0]][this.hits];
    if (this.hits < 3 && s >= lands) puffs.sparks(time, x, floor + 0.06, [12, 6, 3][this.hits++], 1.9);
    const pulse = 0.86 + Math.sin(time * 17) * 0.06 + Math.sin(time * 6.3) * 0.08;
    // as it touches the floor it flares, and then only glows
    const flare = s >= SPARK_LANDS ? Math.exp(-(s - SPARK_LANDS) * 2.6) : 0;
    this.dot.position.set(x, y, 0.45);
    this.dot.scale.setScalar(0.35 + 0.65 * left);
    this.glow.position.set(x, y, 0.5);
    this.glow.scale.setScalar(1.3 + flare * 1.6);
    this.glow.material.uniforms.uGain.value = (0.75 + flare * 0.7) * pulse * left;
    const falling = s < SPARK_LANDS;
    this.tail.visible = falling;
    this.tail.position.set(x, y + 0.9, 0.44);
    this.tail.scale.set(0.16, 1.3, 1);
    this.lamp.power = (falling ? 1.6 : 2.3 + flare * 2.6) * pulse * left;
  }

  private y0: number | null = null;
  /** The floor it fell on: he may jump, it stays. */
  private floor(at: { y: number }) {
    return (this.y0 ??= at.y);
  }

  dispose() {
    for (const m of [this.dot, this.tail, this.glow]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
