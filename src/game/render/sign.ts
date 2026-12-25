import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, roundRect, type Paint } from "./builder";
import { extrasOf } from "./cast";
import { glowing } from "./circuits";
import { halo } from "./props";
import { CASTS } from "./shadow";

/** The white the lost page's number glows with, and what is left in the tubes when it is out. */
const CREAM = new THREE.Color("#fff0d8");
const DEAD = 0.16;
const TIN: Paint = { color: "#b9ac98", shine: 0.5, glow: 0.07, wear: 0.8 };
const FACE: Paint = { color: "#6e2a22", shine: 0.4, glow: 0.05, wear: 0.7 };
const TUBE: Paint = { color: "#ffffff" };

type Line = [x: number, y: number][];

/** The tube of a digit on its face, `z` in front: straight pieces with a ball at each bend. */
function tube(lines: Line[], z: number): THREE.BufferGeometry {
  const b = new Builder();
  for (const line of lines) line.forEach((p, i) => {
    b.add(new THREE.SphereGeometry(0.045, 8, 6), TUBE, { x: p[0], y: p[1], z });
    const q = line[i + 1];
    if (q) b.cylinder(0.045, Math.hypot(q[0] - p[0], q[1] - p[1]), TUBE, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z, rz: Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2 }, 0.045, 8);
  });
  return b.build();
}

const DEPTH = 0.9;

/** The 0 of the sign: the one box that is not a box. From its bottom-left corner, like all of them. */
export function zero(w: number, h: number): THREE.BufferGeometry {
  const shape = (inset: number, hole: boolean) => {
    const s = roundRect(w - inset * 2, h - inset * 2, w * 0.42 - inset);
    if (hole) s.holes.push(new THREE.Path(roundRect(w * 0.3 + inset * 2, h * 0.42 + inset * 2, w * 0.15 + inset).getPoints(8)));
    return s;
  };
  const at = { x: w / 2, y: h / 2 };
  return new Builder().extrude(shape(0.03, true), DEPTH - 0.06, TIN, at).extrude(shape(0.1, true), 0.04, FACE, { ...at, z: DEPTH / 2 }).build();
}

const zeroTube = (w: number, h: number) => tube([[...roundRect(w * 0.65, h * 0.71, w * 0.27).getPoints(5), new THREE.Vector2(-w * 0.055, -h * 0.355)].map((p) => [p.x + w / 2, p.y + h / 2] as [number, number])], DEPTH / 2 + 0.07);

/** Its two 4s, as tall as the 0, standing just behind the way. */
function four(): THREE.BufferGeometry {
  const s = new THREE.Shape([[0.6, 0], [0.86, 0], [0.86, 0.28], [1.04, 0.28], [1.04, 0.52], [0.86, 0.52], [0.86, 1.3], [0.55, 1.3], [0, 0.5], [0, 0.28], [0.6, 0.28]].map(([x, y]) => new THREE.Vector2(x, y)));
  const inner = new THREE.Shape([[0.66, 0.06], [0.8, 0.06], [0.8, 0.34], [0.98, 0.34], [0.98, 0.46], [0.8, 0.46], [0.8, 1.24], [0.59, 1.24], [0.07, 0.48], [0.07, 0.34], [0.66, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new Builder().extrude(s, 0.4, TIN, {}).extrude(inner, 0.04, FACE, { z: 0.22 }).build();
}
const FOUR_LINES: Line[] = [[[0.73, 0.1], [0.73, 1.18], [0.62, 1.18], [0.13, 0.4], [0.94, 0.4]]];
const FOUR_Z = -1.35;

/** Seconds it stutters before it stays on, as old tubes do. */
const STUTTER: [until: number, power: number][] = [[0.08, 0.9], [0.2, 0.05], [0.28, 1], [0.55, 0.12], [0.62, 0.8], [0.75, 0.3]];
export const stutter = (since: number) => STUTTER.find(([until]) => since < until)?.[1] ?? 1;

/** The sign of the lost page, in pieces: it lights once its 0 is back between the 4s, and stays so while it is. */
export class Sign {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly light;
  private readonly glows: ReturnType<typeof halo>[] = [];
  private readonly box: number;
  private readonly plate;
  private since = -1;
  private readonly junk: { dispose(): void }[] = [];

  /** `zeroMesh`: the box drawn as the 0, which carries its own tube wherever it is pushed. */
  constructor(level: LevelData, world: THREE.Material, air: AirUniforms, zeroMesh: THREE.Object3D | undefined) {
    this.box = level.boxes.findIndex((b) => b.look === "zero");
    this.light = glowing(air, CREAM);
    this.junk.push(this.light);
    const shape = level.boxes[this.box];
    this.plate = shape && level.plates.reduce((a, b) => (Math.abs(a.x - shape.x) < Math.abs(b.x - shape.x) ? a : b));
    if (!shape || !zeroMesh) return;
    const digit = (parent: THREE.Object3D, lines: THREE.BufferGeometry, x: number, y: number, z: number, cx: number) => {
      const mesh = new THREE.Mesh(lines, this.light);
      mesh.position.set(x, y, z);
      const glow = halo(air, "#fff0d8", 1.9);
      glow.position.set(x + cx, y + 0.65, z + 0.5);
      parent.add(mesh, glow);
      this.glows.push(glow);
      this.junk.push(lines, glow.geometry, glow.material);
    };
    digit(zeroMesh, zeroTube(shape.w, shape.h), 0, 0, 0, shape.w / 2);
    for (const e of extrasOf(level, "sign-four")) {
      const body = new THREE.Mesh(four(), world);
      body.position.set(e.x - 0.52, e.y, FOUR_Z);
      body.layers.enable(CASTS);
      this.junk.push(body.geometry);
      this.group.add(body);
      digit(this.group, tube(FOUR_LINES, 0.3), e.x - 0.52, e.y, FOUR_Z, 0.52);
      this.lamps.push({ position: new THREE.Vector3(e.x, e.y + 0.8, 0.9), power: 0 });
    }
  }

  draw(next: GameView, cut: boolean, dt: number, still: boolean) {
    const b = next.boxes[this.box];
    if (!b || !this.plate) return;
    // home: down on its plate, not only on its way over it
    const home = Math.abs(b.x - this.plate.x) < 0.3 && Math.abs(b.y - this.plate.y) < 0.1;
    this.since = !home ? -1 : cut || still ? 9 : Math.max(0, this.since) + dt;
    const power = home ? stutter(this.since) : 0;
    this.light.uniforms.uTint.value.copy(CREAM).multiplyScalar(DEAD + power * (1 - DEAD));
    for (const g of this.glows) {
      g.visible = power > 0;
      g.material.uniforms.uGain.value = power * 1.1;
    }
    for (const l of this.lamps) l.power = power;
  }

  dispose() {
    for (const j of this.junk) j.dispose();
  }
}
