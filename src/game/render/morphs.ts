import * as THREE from "three";
import type { GameView, LevelData, Morph, Rect } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { glowBar, stretch, type GlowBar } from "./glow-bar";
import { CASTS } from "./shadow";

const BODY: Paint = { color: "#b9b3a4", shine: 0.6, glow: 0.14, wear: 0.4 };
const LIT: Paint = { color: "#ffdcae", glow: 0.9, wear: 0 };
/** Where the strokes nobody can stand on are: behind him. */
const BEHIND = -1.25;
const THICK = 0.3;

/** A stroke of the icon: the middle, how long it is, its turn, how near, and how much of it there is. */
type Stroke = { x: number; y: number; long: number; rz: number; z: number; size: number };
const { lerp } = THREE.MathUtils;
const blend = (a: Stroke, b: Stroke, k: number): Stroke => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), long: lerp(a.long, b.long, k), rz: lerp(a.rz, b.rz, k), z: lerp(a.z, b.z, k), size: lerp(a.size, b.size, k) });
const lying = (r: Rect): Stroke => ({ x: r.x + r.w / 2, y: r.y + r.h / 2, long: r.w, rz: 0, z: 0, size: 1 });
const slanted = (x: number, y: number, long: number, rz: number): Stroke => ({ x, y, long, rz, z: BEHIND, size: 1 });

/** Both shapes of an icon, stroke by stroke: what each one is before it turns, and after. */
export function strokesOf(m: Morph): { off: Stroke; on: Stroke }[] {
  if (m.look === "menu") {
    // the side with all three bars is ≡; on the other one, two of them cross
    const open = m.parts.every((p) => p.on) ? "on" : "off";
    const bars = m.parts.map((p) => lying(p[open]!));
    const hub = lying(m.parts[1][open === "on" ? "off" : "on"]!);
    const cross = [slanted(hub.x, hub.y, 4.6, Math.PI / 4), hub, slanted(hub.x, hub.y, 4.6, -Math.PI / 4)];
    return bars.map((bar, i) => (open === "on" ? { off: cross[i], on: bar } : { off: bar, on: cross[i] }));
  }
  const steps = m.parts.map((p) => {
    const on = lying(p.on!);
    return { off: p.off ? lying(p.off) : { ...lying(m.parts[2].off!), size: 0 }, on };
  });
  // the upright of the +, which falls over into the long arm of the ✓; and its short one
  const mid = steps[1].off, low = steps[1].on, high = steps[4].on, first = steps[0].on;
  const arm = (a: Stroke, b: Stroke) => slanted((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.25, Math.hypot(b.x - a.x, b.y - a.y) + 0.9, Math.atan2(b.y - a.y, b.x - a.x));
  return [...steps, { off: slanted(mid.x, mid.y, 3.3, Math.PI / 2), on: arm(low, high) }, { off: { ...slanted(mid.x, mid.y, 1, 0), size: 0 }, on: arm(first, low) }];
}

/** The icons as big as rooms. */
export class Morphs {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly items;

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.items = (level.morphs ?? []).map((m) => {
      const strokes = strokesOf(m).map((s) => {
        // one meter long: stretched to what it needs to be
        const b = new Builder().slab(1, THICK, 1, 0.1, BODY, {}).slab(0.95, 0.1, 1.02, 0.04, LIT, { z: 0.01 });
        const mesh = new THREE.Mesh(b.build(), world);
        mesh.layers.enable(CASTS);
        const light = glowBar(air, "#ffb45e", 1, 0.8);
        this.group.add(mesh, light);
        return { ...s, mesh, light };
      });
      const lamp = { position: new THREE.Vector3(strokes[1].off.x, strokes[1].off.y, 1.3), power: 0 };
      this.lamps.push(lamp);
      return { strokes, lamp, heat: 0 };
    });
  }

  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, time: number, still: boolean) {
    this.items.forEach(({ strokes, lamp }, i) => {
      const b = next.morphs[i], a = cut ? b : (prev.morphs[i] ?? b);
      const k = lerp(a.turn, b.turn, alpha);
      // its light is what is left of its time, and near the end it blinks
      const blink = b.on && b.left < 0.25 && !still && Math.sin(time * 26) < 0 ? 0.35 : 1;
      const power = b.on ? (0.35 + 0.65 * b.left) * blink : b.shaking ? 0.6 : 0.22;
      const shake = b.shaking && !still ? Math.sin(time * 74) * 0.03 : 0;
      lamp.power = power;
      for (const s of strokes) {
        const now = blend(s.off, s.on, k);
        this.place(s.mesh, s.light, now, shake, power);
      }
    });
  }

  private place(mesh: THREE.Mesh, light: GlowBar, s: Stroke, shake: number, power: number) {
    const there = s.size > 0.02;
    mesh.visible = light.visible = there;
    if (!there) return;
    mesh.position.set(s.x + shake, s.y, s.z);
    mesh.rotation.z = light.rotation.z = s.rz + shake * 0.4;
    // the ones he can stand on are deep; the ones behind, only a bar
    mesh.scale.set(s.long * s.size, 1, lerp(1.9, 0.35, s.z / BEHIND));
    light.position.set(s.x + shake, s.y, s.z + (s.z < -0.6 ? 0.25 : 1));
    stretch(light, Math.max(0.1, s.long - 0.4) * s.size);
    light.material.uniforms.uGain.value = power * (s.z < -0.6 ? 0.5 : 0.75);
  }

  dispose() {
    for (const { strokes } of this.items) for (const { mesh, light } of strokes) {
      mesh.geometry.dispose();
      light.geometry.dispose();
      light.material.dispose();
    }
  }
}
