import * as THREE from "three";
import type { Dock, GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { glowBar } from "./glow-bar";
import { CASTS } from "./shadow";

const GAP = 0.05;
/** An icon is as tall as it is wide, and this deep. */
const DEEP = 1.9, FRONT = 0.95;
const ROD: Paint = { color: "#3b4548", shine: 0.6, wear: 0.5 };
const INK: Paint = { color: "#eef6f4", glow: 0.55, shine: 0.3, wear: 0.1 };
const FACES = ["#3f6f7a", "#8a5a48", "#5b6a8c", "#4f7a5c", "#8c7746", "#6e5580", "#9a4d45", "#52707e", "#6d7a58"];

type Mark = (b: Builder, x: number, y: number, z: number) => void;
const line = (b: Builder, x: number, y: number, z: number, w: number, h: number, rz = 0) => b.slab(w, h, 0.05, Math.min(w, h) / 2, INK, { x, y, z, rz });
const ring = (b: Builder, x: number, y: number, z: number, r: number) => b.add(new THREE.TorusGeometry(r, 0.035, 6, 24), INK, { x, y, z });

/** What the icons say: a house, a letter, a lens, a folder, the sun, a page, a play mark, a line of code, a star. */
const MARKS: Mark[] = [
  (b, x, y, z) => { line(b, x - 0.14, y + 0.16, z, 0.44, 0.07, 0.72); line(b, x + 0.14, y + 0.16, z, 0.44, 0.07, -0.72); line(b, x - 0.2, y - 0.1, z, 0.07, 0.36); line(b, x + 0.2, y - 0.1, z, 0.07, 0.36); line(b, x, y - 0.26, z, 0.44, 0.07); },
  (b, x, y, z) => { for (const e of [-1, 1]) { line(b, x, y + e * 0.2, z, 0.62, 0.07); line(b, x + e * 0.28, y, z, 0.07, 0.44); line(b, x + e * 0.14, y + 0.08, z, 0.36, 0.06, e * 0.6); } },
  (b, x, y, z) => { ring(b, x - 0.06, y + 0.06, z, 0.2); line(b, x + 0.18, y - 0.18, z, 0.3, 0.08, -0.785); },
  (b, x, y, z) => { line(b, x, y + 0.12, z, 0.62, 0.07); line(b, x - 0.16, y + 0.23, z, 0.28, 0.07); line(b, x, y - 0.24, z, 0.62, 0.07); for (const e of [-1, 1]) line(b, x + e * 0.28, y - 0.06, z, 0.07, 0.4); },
  (b, x, y, z) => { ring(b, x, y, z, 0.14); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(b, x + Math.cos(a) * 0.29, y + Math.sin(a) * 0.29, z, 0.13, 0.06, a); } },
  (b, x, y, z) => { for (const e of [-1, 1]) { line(b, x + e * 0.2, y, z, 0.07, 0.6); line(b, x, y + e * 0.27, z, 0.44, 0.07); } for (const dy of [0.1, -0.04]) line(b, x, y + dy, z, 0.24, 0.05); },
  (b, x, y, z) => { line(b, x - 0.14, y, z, 0.07, 0.52); line(b, x + 0.05, y + 0.13, z, 0.46, 0.07, -0.56); line(b, x + 0.05, y - 0.13, z, 0.46, 0.07, 0.56); },
  (b, x, y, z) => { for (const e of [-1, 1]) for (const k of [-1, 1]) line(b, x + e * 0.24, y + k * 0.08, z, 0.25, 0.06, -e * k * 0.75); line(b, x, y, z, 0.06, 0.5, -0.25); },
  (b, x, y, z) => { for (let i = 0; i < 4; i++) line(b, x, y, z, 0.62, 0.07, (i / 4) * Math.PI); },
];

function icon(d: Dock, n: number, world: THREE.Material) {
  const w = d.w - GAP, b = new Builder();
  const face: Paint = { color: FACES[n % FACES.length], shine: 0.9, wear: 0.25, glow: 0.06 };
  // a plate of glass on a body of its colour, on the rod that pushes it up
  b.slab(w, w, DEEP, 0.26, face, { x: d.w / 2, y: -w / 2, z: FRONT - DEEP / 2 });
  b.block(GAP / 2 + 0.1, -0.05, FRONT - DEEP / 2, w - 0.2, 0.06, DEEP - 0.15, { color: "#b9d3d2", shine: 1, glow: 0.1, wear: 0.15 });
  b.cylinder(0.16, d.rise + 0.8, ROD, { x: d.w / 2, y: -w - (d.rise + 0.8) / 2 + 0.1, z: 0 });
  MARKS[n % MARKS.length](b, d.w / 2, -w / 2, FRONT + 0.02);
  const mesh = new THREE.Mesh(b.build(), world);
  mesh.layers.enable(CASTS);
  return mesh;
}

/** The rows of icons that swell under whoever runs over them. */
export class Docks {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly items;

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    let n = 0;
    this.items = (level.docks ?? []).map((d) => {
      const icons = Array.from({ length: d.n }, () => {
        const mesh = icon(d, n++, world);
        const light = glowBar(air, "#a9e4e6", d.w * 0.5, 0.9);
        this.group.add(mesh, light);
        return { mesh, light };
      });
      const lamp = { position: new THREE.Vector3(d.x, d.y, 1.4), power: 0 };
      this.lamps.push(lamp);
      return { d, icons, lamp };
    });
  }

  draw(prev: GameView, next: GameView, alpha: number, cut: boolean) {
    this.items.forEach(({ d, icons, lamp }, k) => {
      const b = next.docks[k], a = cut ? b : (prev.docks[k] ?? b);
      lamp.power = b.energy;
      lamp.position.set(next.gufi.x, d.y + d.rise * b.energy - 0.3, 1.5);
      icons.forEach(({ mesh, light }, i) => {
        const top = a.tops[i] + (b.tops[i] - a.tops[i]) * alpha;
        // a hair over the floor it lies in: level with it the two would flicker
        mesh.position.set(d.x + i * d.w, d.y + top + 0.012, 0);
        light.position.set(d.x + (i + 0.5) * d.w, d.y + top - 0.5, FRONT + 0.1);
        const gain = top / d.rise;
        light.visible = gain > 0.02;
        light.material.uniforms.uGain.value = gain * 0.7;
      });
    });
  }

  dispose() {
    for (const { icons } of this.items) for (const { mesh, light } of icons) {
      mesh.geometry.dispose();
      light.geometry.dispose();
      light.material.dispose();
    }
  }
}
