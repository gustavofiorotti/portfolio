import * as THREE from "three";
import { TUBE_WARNS } from "../core/tuning";
import type { GameView, LevelData, Tube } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { glowBar, type GlowBar } from "./glow-bar";

const RED = "#ff4a3d", AMBER = "#ff9d4a";
const OFF: Paint = { color: "#4a4346", shine: 0.9, wear: 0.4 };
const CAP: Paint = { color: "#1b1a1d", shine: 0.4, wear: 0.6 };
/** What only draws the number stands behind the way. */
const BACK = -1;

type Stroke = [x: number, y: number, toX: number, toY: number];

/** The rest of each figure, round the tube that holds him; they light and go out together. */
const figure = (t: Tube): Stroke[] => {
  const y = t.y + t.h / 2, end = t.x + t.w;
  if (t.id.startsWith("four")) return [[t.x + 0.1, y, t.x + 2.9, y + 4], [end - 1, y - 2.2, end - 1, y + 4]];
  if (t.id === "zero-low") return [[t.x, y + 0.5, t.x, y + 3.4], [end, y + 0.5, end, y + 3.4]];
  // the head of the arrow
  if (t.id === "arrow-6") return [[t.x - 0.4, y + 2.1, end + 0.5, y], [t.x - 0.4, y - 2.1, end + 0.5, y]];
  return [];
};

/** Up to how bright a tube is: it stutters before it goes out, and once before it is back. */
export function shineOf(on: boolean, left: number, time: number, still: boolean): number {
  if (on && left > TUBE_WARNS) return 1;
  if (still) return on ? 0.45 : 0;
  const beat = Math.sin(time * 61) + Math.sin(time * 37);
  if (on) return beat > 0.1 ? 0.95 : 0.22;
  return left < 0.3 && beat > 0.9 ? 0.3 : 0;
}

/** The sign of the page that does not exist, and the arrow after it. */
export class Neon {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number; color: THREE.Color }[] = [];
  private readonly items;

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.items = (level.tubes ?? []).map((t) => {
      const color = t.id.startsWith("arrow") ? AMBER : RED;
      const strokes = figure(t), y = t.y + t.h / 2, r = t.h / 2;
      const build = (paint: Paint) => {
        const b = new Builder();
        b.cylinder(r, t.w - 0.2, paint, { x: t.x + t.w / 2, y, rz: Math.PI / 2 }, r, 14);
        for (const [x0, y0, x1, y1] of strokes) b.cylinder(r * 0.8, Math.hypot(x1 - x0, y1 - y0), paint, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: BACK, rz: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 }, r * 0.8, 12);
        return b;
      };
      const off = build(OFF);
      // the caps it is held by, and the wires up to where it hangs from
      for (const x of [t.x + 0.05, t.x + t.w - 0.05]) {
        off.cylinder(r * 1.15, 0.2, CAP, { x, y, rz: Math.PI / 2 }, r * 1.15, 12);
        off.cable([x, y, -0.1], [x + (x < t.x + 1 ? -0.3 : 0.3), y + 11, -2.4], 0, 0.02, CAP, 2);
      }
      const dead = new THREE.Mesh(off.build(), world);
      const lit = new THREE.Mesh(build({ color: t.id.startsWith("arrow") ? "#ffd9ae" : "#ffc2b8", glow: 1.5, wear: 0 }).build(), world);
      const lights: GlowBar[] = [];
      const shine = (x: number, at: number, z: number, long: number, rz: number, spread: number) => {
        const g = glowBar(air, color, long, spread);
        g.position.set(x, at, z);
        g.rotation.z = rz;
        lights.push(g);
      };
      shine(t.x + t.w / 2, y, 0.3, t.w - 0.2, 0, 1.3);
      for (const [x0, y0, x1, y1] of strokes) shine((x0 + x1) / 2, (y0 + y1) / 2, BACK + 0.2, Math.hypot(x1 - x0, y1 - y0), Math.atan2(y1 - y0, x1 - x0), 1.1);
      this.group.add(dead, lit, ...lights);
      const lamp = { position: new THREE.Vector3(t.x + t.w / 2, y + (strokes.length ? 1.2 : 0.3), 0.9), power: 0, color: new THREE.Color(color) };
      this.lamps.push(lamp);
      return { dead, lit, lights, lamp };
    });
  }

  draw(next: GameView, time: number, still: boolean) {
    this.items.forEach(({ dead, lit, lights, lamp }, i) => {
      const { on, left } = next.tubes[i];
      const k = shineOf(on, left, time, still);
      lit.visible = k > 0.4;
      dead.visible = true;
      for (const l of lights) {
        l.visible = k > 0;
        l.material.uniforms.uGain.value = k;
      }
      lamp.power = k;
    });
  }

  dispose() {
    for (const { dead, lit, lights } of this.items) {
      dead.geometry.dispose();
      lit.geometry.dispose();
      for (const l of lights) {
        l.geometry.dispose();
        l.material.dispose();
      }
    }
  }
}
