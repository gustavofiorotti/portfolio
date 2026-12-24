import * as THREE from "three";
import type { Crumble, LevelData } from "../core/types";
import { Builder, type Paint } from "./builder";
import type { Puffs } from "./particles";
import { random } from "./random";
import { CASTS } from "./shadow";

const PANE: Paint = { color: "#7fa6aa", shine: 1, glow: 0.12, wear: 0.05 };
const EDGE: Paint = { color: "#cfe9e8", shine: 1, glow: 0.4, wear: 0 };
/** How deep the pane is, from its far edge to the one towards us. */
const BACK = -1.5, FRONT = 0.8;
/** The cracks: this many out from where he hit it, crossed by rings at these distances. */
const RAYS = 11;
const RINGS = [0, 0.32, 0.8, 1.5, 9];
const GRAVITY = 17;
const CRUMBS = 14;

type P = [number, number];

/** What is left of a polygon on one side of a line of the kind `sign * axis <= limit`. */
function cut(points: P[], axis: 0 | 1, sign: 1 | -1, limit: number): P[] {
  const out: P[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const da = limit - a[axis] * sign, db = limit - b[axis] * sign;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
  });
  return out;
}

/** The pieces of a pane `w` wide hit at `hit`, as polygons in x and z: together they are all of it. */
export function shardsOf(w: number, hit: P, seed: number): P[][] {
  const rnd = random(seed);
  const rays = Array.from({ length: RAYS }, (_, i) => ((i + rnd.range(-0.3, 0.3)) / RAYS) * Math.PI * 2);
  const at = (ray: number, ring: number): P => {
    const a = rays[ray % RAYS];
    const r = RINGS[ring] * (ring > 0 && ring < RINGS.length - 1 ? 0.85 + 0.3 * ((ray * 7 + ring * 3) % 5) / 5 : 1);
    return [hit[0] + Math.cos(a) * r, hit[1] + Math.sin(a) * r];
  };
  const out: P[][] = [];
  for (let ring = 1; ring < RINGS.length; ring++) for (let ray = 0; ray < RAYS; ray++) {
    let piece: P[] = [at(ray, ring - 1), at(ray, ring), at(ray + 1, ring)];
    if (ring > 1) piece.push(at(ray + 1, ring - 1));
    for (const [axis, sign, limit] of [[0, -1, 0], [0, 1, w], [1, -1, -BACK], [1, 1, FRONT]] as const) if (piece.length) piece = cut(piece, axis, sign, limit);
    if (piece.length > 2 && areaOf(piece) > 0.004) out.push(piece);
  }
  return out;
}

export const areaOf = (p: P[]) => Math.abs(p.reduce((sum, a, i) => sum + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2;

type Shard = { mesh: THREE.Mesh; home: THREE.Vector3; speed: THREE.Vector3; spin: THREE.Vector3; wait: number; rests: boolean };

/** One pane of the dock that bursts: pieces that leave from where it was hit, tumble, hit the floor under it and stay there. */
export class Pane {
  readonly group = new THREE.Group();
  private readonly shards: Shard[];
  private readonly floor: number;
  /** Seconds since it broke; null: whole, or broken before anyone was here to see it. */
  private t: number | null = null;

  constructor(private readonly c: Crumble, level: LevelData, world: THREE.Material, seed: number) {
    const rnd = random(seed);
    const under = level.solids.filter((s) => c.x + c.w / 2 > s.x && c.x + c.w / 2 < s.x + s.w && s.y + s.h < c.y - 0.5).map((s) => s.y + s.h);
    this.floor = under.length ? Math.max(...under) : -Infinity;
    const hit: P = [c.w * 0.52, -0.1];
    const piece = (points: P[], thick: number, y: number, small: boolean): Shard => {
      const mx = points.reduce((s, p) => s + p[0], 0) / points.length, mz = points.reduce((s, p) => s + p[1], 0) / points.length;
      const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2((x - mx) * 0.94, -(z - mz) * 0.94)));
      const b = new Builder().extrude(shape, thick, PANE, { rx: -Math.PI / 2 });
      // its broken rim catches the light
      b.extrude(shape, thick * 0.16, EDGE, { rx: -Math.PI / 2, y: thick * 0.45 });
      const mesh = new THREE.Mesh(b.build(), world);
      mesh.layers.enable(CASTS);
      const away = new THREE.Vector2(mx - hit[0], mz - hit[1]);
      const far = away.length();
      away.normalize();
      const v = rnd.range(0.7, 1.9) * (small ? 1.7 : 1);
      this.group.add(mesh);
      return {
        mesh, home: new THREE.Vector3(c.x + mx, c.y + y, mz), wait: far * 0.075, rests: false,
        speed: new THREE.Vector3(away.x * v, small ? rnd.range(0.4, 2.6) : rnd.range(-1.6, 0.5), away.y * v * 0.6),
        spin: new THREE.Vector3(rnd.range(-7, 7), rnd.range(-3, 3), rnd.range(-7, 7)),
      };
    };
    this.shards = shardsOf(c.w, hit, seed).map((p) => piece(p, c.h * 0.8, c.h / 2, false));
    for (let i = 0; i < CRUMBS; i++) {
      const [x, z, r] = [rnd.range(0.2, c.w - 0.2), rnd.range(-0.9, 0.7), rnd.range(0.04, 0.1)];
      this.shards.push(piece([[x - r, z], [x + r, z - r * 0.8], [x + r * 0.3, z + r * 1.4]], 0.03, c.h, true));
    }
    this.group.visible = false;
  }

  /** `now`: it breaks in this very frame. */
  draw(broken: boolean, now: boolean, time: number, dt: number, puffs: Puffs) {
    if (!broken) {
      this.t = null;
      this.group.visible = false;
      return;
    }
    if (now) {
      this.t = 0;
      for (const s of this.shards) {
        s.mesh.position.copy(s.home);
        s.mesh.rotation.set(0, 0, 0);
        s.mesh.visible = true;
        s.rests = false;
      }
      this.group.visible = true;
      puffs.glints(time, this.c.x + this.c.w / 2, this.c.y + this.c.h, 26);
    }
    if (this.t === null) return;
    this.t += dt;
    for (const s of this.shards) {
      const { position: p, rotation: r } = s.mesh;
      const t = this.t - s.wait;
      if (t <= 0 || s.rests || !s.mesh.visible) continue;
      if (t - dt <= 0) s.mesh.userData.v = s.speed.clone();
      const v = s.mesh.userData.v as THREE.Vector3;
      v.y -= GRAVITY * dt;
      p.addScaledVector(v, dt);
      r.set(r.x + s.spin.x * dt, r.y + s.spin.y * dt, r.z + s.spin.z * dt);
      if (p.y < this.floor + 0.05) {
        p.y = this.floor + 0.05;
        if (v.y < -2.2) {
          if (s.wait < 0.09) puffs.glints(time, p.x, p.y, 2);
          v.set(v.x * 0.55, v.y * -0.2, v.z * 0.55);
        } else {
          // lies down flat, on whichever side it was coming to
          r.x = Math.round(r.x / Math.PI) * Math.PI + s.spin.x * 0.012;
          r.z = Math.round(r.z / Math.PI) * Math.PI + s.spin.z * 0.012;
          s.rests = true;
        }
      } else if (p.y < this.c.y - 16) s.mesh.visible = false;
    }
  }

  dispose() {
    for (const s of this.shards) s.mesh.geometry.dispose();
  }
}
