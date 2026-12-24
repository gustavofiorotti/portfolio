import * as THREE from "three";
import type { LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { extrasOf } from "./cast";
import type { Puffs } from "./particles";
import { random } from "./random";
import { sparksAt, sparkTick } from "./spark-clock";

const RADIUS = 0.045;
/** Meters of cable in one mesh: only the ones in view are drawn. */
const PIECE = 24;

/**
 * The ways it runs, in heights over the floor: along the foot of things, behind them, up by the
 * ceiling, and out of sight past the far edge of the floor.
 */
const RUNS = [
  { from: 0.2, to: 0.35, z: -5.75, sag: 0.04 },
  { from: 1.4, to: 2.6, z: -5.85, sag: 0.6 },
  { from: 5, to: 6.2, z: -5.2, sag: 0.4 },
  { from: -1.1, to: -0.9, z: -6.7, sag: 0 },
];

const vertex = /* glsl */ `
  attribute float aAlong;
  varying float vAlong;
  varying vec3 vP, vN;
  void main() {
    vP = position; // built in place
    vN = normal;
    vAlong = aAlong;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uFront;
  varying float vAlong;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    float braid = 0.8 + 0.2 * step(0.5, fract(vAlong * 5.0));
    vec3 base = vec3(0.3, 0.18, 0.1) * braid;
    vec3 col = base * (mix(uLow * 0.5, uHigh * 0.7, n.y * 0.5 + 0.5) + uKey * max(dot(n, uDir), 0.0) * gaps(vP) * 0.35 + lamps(vP, n) * 1.6);
    // the end: the light is back in everything it has already gone through
    float back = smoothstep(uFront - 0.4, uFront + 0.6, vAlong);
    float hot = back * exp(-max(0.0, vAlong - uFront) * 0.22);
    col += vec3(1.0, 0.66, 0.32) * (back * 0.45 + hot * 1.8);
    gl_FragColor = finish(through(col, vP), 1.0);
  }`;

/** Top of the floor or ledge nearest to where he should be walking at `x`. */
function floorNear(level: LevelData, x: number, y: number): number {
  let best = y, off = 3;
  for (const s of level.solids) {
    if (s.kind === "wall" || x < s.x || x > s.x + s.w) continue;
    const d = Math.abs(s.y + s.h - y);
    if (d < off) [best, off] = [s.y + s.h, d];
  }
  return best;
}

type Hook = { x: number; y: number; z: number; sag: number };

/** Where it is held, in the order he walks: the checkpoints are the way, however it folds. */
export function hooks(level: LevelData): Hook[] {
  const rnd = random(8);
  const way = [level.start, ...level.checkpoints, level.bobby];
  const out: Hook[] = [{ x: level.start.x - 0.6, y: level.start.y + 7.4, z: -3, sag: 0 }]; // it comes down from the page's switch (page-switch.ts)
  let run = RUNS[1], left = 2;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i];
    const last = i === way.length - 1;
    const many = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 6.5));
    for (let k = 1; k <= many; k++) {
      const x = a.x + ((b.x - a.x) * k) / many, y = a.y + ((b.y - a.y) * k) / many;
      if (last && k === many) break;
      if (left-- <= 0) {
        run = rnd.pick(RUNS.filter((r) => r !== run));
        left = Math.floor(rnd.range(1, 4));
      }
      out.push({ x, y: floorNear(level, x, y) + rnd.range(run.from, run.to), z: run.z, sag: run.sag * rnd.range(0.6, 1.2) });
    }
  }
  // and it ends in Bobby's corner, on the floor beside him
  const { x, y } = level.bobby;
  out.push({ x: x - 2.6, y: y + 1.2, z: -2.4, sag: 0.1 }, { x: x - 1.25, y: y + 0.12, z: -0.6, sag: 0 });
  return out;
}

/** Room it leaves around a hidden place, and how far before it it starts to turn away. */
const CLEAR = 0.4;
const TURN = 2;

/** Every point it goes through: under a hidden place when that is high up, over it otherwise. */
export function route(level: LevelData): THREE.Vector3[] {
  const all = hooks(level);
  const out = [new THREE.Vector3(all[0].x, all[0].y, all[0].z)];
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1], b = all[i];
    const steps = Math.max(5, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 0.7));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      // it changes height and depth in a soft bend, not in a straight slope
      const bend = t * t * (3 - 2 * t);
      const p = new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * bend - b.sag * 4 * t * (1 - t), a.z + (b.z - a.z) * bend);
      for (const v of level.veils) {
        const off = Math.max(v.x - p.x, p.x - v.x - v.w, 0);
        if (off > TURN || p.y < v.y - 3 || p.y > v.y + v.h + 3) continue;
        const under = p.y < v.y + v.h / 2;
        const y = under ? Math.min(p.y, v.y - CLEAR) : Math.max(p.y, v.y + v.h + CLEAR);
        p.y += (y - p.y) * THREE.MathUtils.smoothstep(TURN - off, 0, TURN - CLEAR);
      }
      out.push(p);
    }
  }
  return out;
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
  /** How far along the cable each point is, in meters. */
  private readonly along: number[] = [0];
  private readonly front = { value: 1e6 };
  private readonly breaks: { at: THREE.Vector3; seed: number; tick: number; lamp: { position: THREE.Vector3; power: number } }[];

  constructor(level: LevelData, air: AirUniforms) {
    this.material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...air, uFront: this.front } });
    this.points = route(level);
    const all = this.points, { along } = this;
    for (let i = 1; i < all.length; i++) along.push(along[i - 1] + all[i].distanceTo(all[i - 1]));
    for (let i = 0; i < all.length - 1; ) {
      let j = i + 1;
      while (j < all.length - 1 && along[j] - along[i] < PIECE) j++;
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all.slice(i, j + 1)), (j - i) * 2, RADIUS, 5);
      const uv = g.attributes.uv;
      const own = new Float32Array(uv.count);
      for (let k = 0; k < uv.count; k++) own[k] = along[i] + uv.getX(k) * (along[j] - along[i]);
      g.setAttribute("aAlong", new THREE.BufferAttribute(own, 1));
      g.deleteAttribute("uv");
      this.group.add(new THREE.Mesh(g, this.material));
      i = j;
    }
    // bare spots, where it still sparks
    this.breaks = extrasOf(level, "cable-spark").map((e, seed) => {
      const off = (p: THREE.Vector3) => Math.hypot(p.x - e.x, p.y - e.y);
      const at = all.reduce((best, p) => (off(p) < off(best) ? p : best)).clone();
      const lamp = { position: at.clone().setZ(at.z + 1.2), power: 0 };
      this.lamps.push(lamp);
      return { at, seed, tick: -1, lamp };
    });
  }

  /** Meters of it. */
  get length() {
    return this.along[this.along.length - 1];
  }

  draw(time: number, dt: number, x: number, puffs: Puffs, still: boolean) {
    const tick = sparkTick(time);
    for (const b of this.breaks) {
      b.lamp.power = Math.max(0, b.lamp.power - dt * 5);
      if (still || Math.abs(b.at.x - x) > 14 || tick === b.tick || !sparksAt(b.seed, time)) continue;
      b.tick = tick;
      b.lamp.power = 1;
      puffs.sparks(time, b.at.x, b.at.y, 6, 1.9);
    }
  }

  /** How far along the light has come back to, or null before the end. */
  lit(front: number | null) {
    this.front.value = front ?? 1e6;
  }

  /** The point `meters` along it. */
  at(meters: number): THREE.Vector3 {
    let lo = 0, hi = this.points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.along[mid] < meters) lo = mid;
      else hi = mid;
    }
    return this.points[hi];
  }

  dispose() {
    for (const m of this.group.children) (m as THREE.Mesh).geometry.dispose();
    this.material.dispose();
  }
}
