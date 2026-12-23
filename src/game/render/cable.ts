import * as THREE from "three";
import type { LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import type { Puffs } from "./particles";
import { random } from "./random";

/** Behind the path and in front of the scenery, so it can always be followed. */
const Z = -2.75;
const RADIUS = 0.055;
/** Meters of cable in one mesh: only the ones in view are drawn. */
const PIECE = 24;

const vertex = /* glsl */ `
  varying vec3 vP, vN;
  void main() {
    vP = position; // built in place
    vN = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uFront;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    // braided cloth, worn pale: the one thing down here with that colour from end to end
    float braid = 0.8 + 0.2 * step(0.5, fract(vP.x * 5.0 + vP.y * 5.0));
    vec3 base = vec3(0.62, 0.36, 0.17) * braid;
    vec3 col = base * (mix(uLow * 0.5, uHigh * 0.9, n.y * 0.5 + 0.5) + uKey * max(dot(n, uDir), 0.0) * gaps(vP) * 0.6 + lamps(vP, n) + 0.05);
    // what is left of the current: now and then a faint light runs past him, the way he should go
    float head = uDawn.w - 5.0 + mod(uTime, 8.0) * 6.5;
    float run = exp(-pow((vP.x - head) * 0.55, 2.0)) * smoothstep(8.0, 6.0, mod(uTime, 8.0)) * smoothstep(0.0, 0.8, mod(uTime, 8.0));
    col += vec3(1.0, 0.62, 0.28) * run * 0.5;
    // the end: the light is back in everything it has already gone through
    float back = smoothstep(uFront - 0.4, uFront + 0.6, vP.x);
    float hot = back * exp(-max(0.0, vP.x - uFront) * 0.22);
    col += vec3(1.0, 0.66, 0.32) * (back * 0.45 + hot * 1.8);
    gl_FragColor = finish(through(col, vP), 1.0);
  }`;

/** Top of whatever he walks on at `x`: grounds and low steps, not the walls. */
function pathAt(level: LevelData, x: number, before: number): number {
  let top: number | null = null;
  for (const s of level.solids) if (s.kind === "ground" && x >= s.x && x <= s.x + s.w) top = Math.max(top ?? -Infinity, s.y + s.h);
  return top ?? before;
}

/** Where it hangs from: a hook every few meters, over everything that stands on the path there. */
export function hooks(level: LevelData): [number, number][] {
  if (level.wire?.points.length) return laid(level);
  const rnd = random(8);
  const from = level.start.x, to = level.bobby.x;
  const out: [number, number][] = [[from - 0.6, 7.5]]; // it comes down from the page
  let floor = 0;
  for (let x = from + 1.6; x < to - 5; x += rnd.range(5, 8.5)) {
    floor = pathAt(level, x, floor);
    let y = floor + rnd.range(2.3, 3.3);
    for (const s of level.solids) if (s.kind === "wall" && s.y + s.h < floor + 6 && x > s.x - 1.5 && x < s.x + s.w + 1.5) y = Math.max(y, s.y + s.h + 0.5);
    out.push([x, y]);
  }
  // and it ends in Bobby's corner, on the floor beside him
  out.push([to - 2.6, level.bobby.y + 1.2], [to - 1.25, level.bobby.y + 0.12]);
  return out;
}

/** The wire as the levels lay it, from under the page's switch to Bobby's hand. */
function laid(level: LevelData): [number, number][] {
  const points = level.wire!.points.map(({ x, y }): [number, number] => [x, y]);
  const [x] = points[0];
  return [[x - 1.4, 8], ...points];
}

function line(points: [number, number][]): THREE.Vector3[] {
  const rnd = random(19);
  const out: THREE.Vector3[] = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const sag = i === 1 || i >= points.length - 1 ? 0.05 : rnd.range(0.35, 0.9);
    const steps = Math.max(5, Math.round((bx - ax) / 0.7));
    for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
      const t = k / steps;
      out.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), Z));
    }
  }
  return out;
}

/** Room it leaves around a hidden place, and how far before it it starts to turn away. */
const CLEAR = 0.4;
const TURN = 2;

/** Every point it goes through: under a hidden place when that is high up, over it otherwise. */
export function route(level: LevelData): THREE.Vector3[] {
  const all = line(hooks(level));
  for (const p of all) {
    const floor = pathAt(level, p.x, 0);
    for (const v of level.veils ?? []) {
      const off = Math.max(v.x - p.x, p.x - v.x - v.w, 0);
      if (off > TURN) continue;
      const under = v.y - floor > 1.5;
      const y = under ? Math.min(p.y, v.y - CLEAR) : Math.max(p.y, v.y + v.h + CLEAR);
      p.y += (y - p.y) * THREE.MathUtils.smoothstep(TURN - off, 0, TURN - CLEAR);
    }
  }
  return all;
}

/**
 * The cable from the broken switch to Bobby: it runs along the whole way and nobody points at it.
 * It never goes into a hidden place: where the cable does not go, there is something to find.
 */
export class Cable {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly material: THREE.ShaderMaterial;
  private readonly points: THREE.Vector3[];
  private readonly front = { value: 1e6 };
  private readonly breaks: { at: THREE.Vector3; seed: number; next: number; lamp: { position: THREE.Vector3; power: number } }[] = [];

  constructor(level: LevelData, air: AirUniforms) {
    this.material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...air, uFront: this.front } });
    this.points = route(level);
    const all = this.points;
    for (let i = 0; i < all.length - 1; ) {
      let j = i + 1;
      while (j < all.length - 1 && all[j].x - all[i].x < PIECE) j++;
      const points = all.slice(i, j + 1);
      if (points.length > 1) this.group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, RADIUS, 6), this.material));
      i = j;
    }
    // bare spots, where it still sparks
    for (const [n, x] of (level.wire?.sparks ?? []).entries()) {
      const at = all.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best)).clone();
      const lamp = { position: at.clone().setZ(Z + 1.2), power: 0 };
      this.lamps.push(lamp);
      this.breaks.push({ at, seed: n, next: 0, lamp });
    }
  }

  /** Where its two ends are, as x. */
  get ends() {
    return { from: this.points[0].x, to: this.points[this.points.length - 1].x };
  }

  draw(time: number, dt: number, x: number, puffs: Puffs, still: boolean) {
    for (const b of this.breaks) {
      b.lamp.power = Math.max(0, b.lamp.power - dt * 5);
      if (still || Math.abs(b.at.x - x) > 14 || time < b.next) continue;
      // in twos and threes, then a long silence
      b.next = time + (Math.sin(time * 31 + b.seed) > -0.2 ? 0.12 : 2.6);
      b.lamp.power = 1;
      puffs.sparks(time, b.at.x, b.at.y, 6, 1.9);
    }
  }

  /** World x the light has come back to, or null before the end. */
  lit(front: number | null) {
    this.front.value = front ?? 1e6;
  }

  /** The cable's point at `x`. */
  at(x: number): THREE.Vector3 {
    let lo = 0, hi = this.points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.points[mid].x < x) lo = mid;
      else hi = mid;
    }
    return this.points[hi];
  }

  dispose() {
    for (const m of this.group.children) (m as THREE.Mesh).geometry.dispose();
    this.material.dispose();
  }
}
