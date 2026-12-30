import * as THREE from "three";
import type { GameView, LevelData, Phantom, Switch } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder } from "./builder";
import { halo } from "./props";
import { CASTS } from "./shadow";
import { ease } from "./spring";

/** One colour for each side of a circuit: the switch wears the colour of what is there right now. */
const ON = new THREE.Color("#ffab4a");
const OFF = new THREE.Color("#69b4ff");

const vertex = /* glsl */ `
  varying vec3 vP;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uTint;
  uniform float uThere;
  varying vec3 vP;
  void main() {
    // not there: only a faint dashed outline of where it would be
    float dash = step(0.5, fract((vP.x + vP.y) * 3.0 - uTime * 0.25));
    float gain = mix(0.32 * dash, 1.9, uThere);
    if (gain < 0.01) discard;
    gl_FragColor = finish(uTint * gain, 1.0);
  }`;

export const glowing = (air: AirUniforms, tint: THREE.Color) =>
  new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...air, uTint: { value: tint.clone() }, uThere: { value: 1 } } });

/** The one the page had for a while, in porcelain: old, and the only one of its kind that still works. */
const CHINA = { color: "#ece6d8", shine: 0.95, glow: 0.06, wear: 0.15 };
const SUN = { color: "#c98a2e", shine: 0.6, glow: 0.12, wear: 0.4 };
const MOON = { color: "#4f6f92", shine: 0.6, glow: 0.12, wear: 0.4 };

/** Painted on its key: the sun over the moon, `dy` from its middle. */
function sunAndMoon(set: Builder, r: number, dy: number, z: number) {
  set.add(new THREE.CircleGeometry(r * 0.55, 24), SUN, { y: dy, z });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    set.slab(r * 0.12, r * 0.32, 0.01, r * 0.05, SUN, { x: Math.sin(a) * r * 0.86, y: dy + Math.cos(a) * r * 0.86, z, rz: -a });
  }
  const moon = new THREE.Shape().absarc(0, 0, r * 0.8, Math.PI * 0.35, Math.PI * 1.65, false);
  moon.quadraticCurveTo(-r * 0.35, 0, Math.cos(Math.PI * 0.35) * r * 0.8, Math.sin(Math.PI * 0.35) * r * 0.8);
  set.add(new THREE.ShapeGeometry(moon), MOON, { y: -dy, z });
}

/** Wall switches like the one Bobby broke, and the platforms their circuits bring in and out. */
export class Circuits {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number; color: THREE.Color }[] = [];
  private readonly switches;
  private readonly phantoms;
  private readonly junk: { dispose(): void }[] = [];

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.switches = level.switches.map((s) => {
      if (s.look === "under") return this.under(s, world, air);
      const x = s.x + s.w / 2;
      const y = s.y + s.h / 2;
      const h = Math.max(s.h, 0.9);
      const w = h * 0.66;
      const plate = new Builder();
      const china = s.look === "china";
      plate.slab(w, h, 0.12, 0.12 * (china ? 3 : 1), china ? CHINA : { color: "#c9c4b8", shine: 0.5, wear: 0.35 }, { x, y, z: -0.62 });
      plate.slab(w * 0.56, h * 0.64, 0.05, 0.05, { color: "#2a2724", wear: 0.3 }, { x, y, z: -0.55 });
      // a post, so it stands on its own wherever the level puts it
      plate.block(x - 0.07, s.y - 0.4, -0.78, 0.14, h + 0.4, 0.14, { color: "#25282b", shine: 0.4, wear: 0.6 });
      const base = new THREE.Mesh(plate.build(), world);
      base.layers.enable(CASTS);
      const cap = new Builder().slab(w * 0.48, h * 0.56, 0.12, china ? 0.16 : 0.04, china ? CHINA : { color: "#dcd7cb", shine: 0.6, wear: 0.25 }, {});
      if (china) sunAndMoon(cap, w * 0.1, h * 0.15, 0.07);
      const key = new THREE.Mesh(cap.build(), world);
      key.position.set(x, y, -0.5);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowing(air, OFF));
      led.position.set(x, y + h * 0.41, -0.52);
      const glow = halo(air, "#ffffff", 0.95);
      glow.position.set(x, y + h * 0.2, -0.35);
      this.group.add(base, key, led, glow);
      this.junk.push(base.geometry, key.geometry, led.geometry, led.material, glow.geometry, glow.material);
      const lamp = { position: new THREE.Vector3(x, y, 0.5), power: 0.7, color: new THREE.Color() };
      this.lamps.push(lamp);
      return { key, led, glow, lamp, x, y, tilt: 0, pop: 0, near: 0, was: false, sets: null as boolean | null };
    });

    this.phantoms = level.phantoms.map((p) => {
      const tint = p.when ? ON : OFF;
      if (p.look === "stroke") return this.stroke(p, tint, world, air);
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      const body = new THREE.Mesh(new Builder().slab(p.w - 0.05, p.h - 0.05, 2.2, 0.05, { color: p.when ? "#8a6f55" : "#566879", shine: 0.7, wear: 0.5 }, {}).build(), world);
      body.layers.enable(CASTS);
      body.position.set(cx, cy, -0.3);
      // the rim: twelve thin rods, always there
      const rim: THREE.BufferGeometry[] = [];
      const t = 0.035;
      const b = new Builder();
      const paint = { color: "#ffffff" };
      for (const z of [-1.4, 0.8]) for (const e of [-1, 1]) {
        b.add(new THREE.BoxGeometry(p.w, t, t), paint, { y: (e * p.h) / 2, z });
        b.add(new THREE.BoxGeometry(t, p.h, t), paint, { x: (e * p.w) / 2, z });
      }
      for (const e of [-1, 1]) b.add(new THREE.BoxGeometry(t, t, 2.2), paint, { x: (e * p.w) / 2, y: p.h / 2, z: -0.3 });
      rim.push(b.build());
      const edge = new THREE.Mesh(rim[0], glowing(air, tint));
      edge.position.set(cx, cy, 0);
      this.group.add(body, edge);
      this.junk.push(body.geometry, rim[0], edge.material);
      return { body, edge, k: -1, bars: null };
    });
  }

  /** A round button that hangs from the switch over it, face down, for his head. Lit only while it has something to undo. */
  private under(s: Switch, world: THREE.Material, air: AirUniforms) {
    const x = s.x + s.w / 2;
    const y = s.y;
    const top = s.y + s.h;
    const housing = new Builder()
      // up behind the plate of the switch: the two are one thing
      .block(x - s.w * 0.3, top - 0.1, -0.62, s.w * 0.6, 0.55, 0.14, { color: "#25282b", shine: 0.4, wear: 0.6 })
      .cylinder(s.w * 0.5, 0.2, CHINA, { x, y: top - 0.1, z: -0.5 }, s.w * 0.42, 28);
    const base = new THREE.Mesh(housing.build(), world);
    base.layers.enable(CASTS);
    const key = new THREE.Mesh(new Builder().cylinder(s.w * 0.4, 0.26, { color: "#c4472f", glow: 0.35, shine: 0.7, wear: 0.3 }, {}, s.w * 0.4, 28).build(), world);
    key.position.set(x, y + 0.13, -0.5);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowing(air, OFF));
    led.position.set(x, top - 0.1, -0.5 + s.w * 0.5);
    const glow = halo(air, "#ffffff", 0.95);
    glow.position.set(x, y + 0.1, -0.2);
    this.group.add(base, key, led, glow);
    this.junk.push(base.geometry, key.geometry, led.geometry, led.material, glow.geometry, glow.material);
    const lamp = { position: new THREE.Vector3(x, y, 0.5), power: 0.7, color: new THREE.Color() };
    this.lamps.push(lamp);
    return { key, led, glow, lamp, x, y: y + 0.13, tilt: 0, pop: 0, near: 0, was: false, sets: s.sets ?? null };
  }

  /**
   * One that is a thick stroke while it is there, and folds into an × when it goes, as the icons of
   * the page do. The × stands behind the way: it is seen, and nobody would try to walk on it.
   */
  private stroke(p: Phantom, tint: THREE.Color, world: THREE.Material, air: AirUniforms) {
    const bars = [-0.86, 0.26].map((z, i) => {
      const bar = new THREE.Group();
      const body = new THREE.Mesh(new Builder().slab(p.w, p.h - 0.04, 1.06, 0.12, { color: p.when ? "#a07a55" : "#5f7890", shine: 0.7, wear: 0.4 }, {}).build(), world);
      body.layers.enable(CASTS);
      const line = new Builder();
      for (const e of [-1, 1]) line.slab(p.w - 0.16, 0.035, 0.03, 0.01, { color: "#ffffff" }, { y: (e * (p.h - 0.06)) / 2, z: 0.54 });
      const edge = new THREE.Mesh(line.build(), glowing(air, tint));
      bar.add(body, edge);
      this.group.add(bar);
      this.junk.push(body.geometry, edge.geometry, edge.material);
      return { bar, edge, z, turn: i ? -1 : 1 };
    });
    return { body: null, edge: null, k: -1, bars, at: { x: p.x + p.w / 2, y: p.y + p.h / 2, w: p.w } };
  }

  draw(next: GameView, cut: boolean, dt: number, still: boolean) {
    this.switches.forEach((s, i) => {
      const on = next.switches[i]?.on ?? false;
      if (on !== s.was && !cut) s.pop = 1;
      s.was = on;
      s.pop = Math.max(0, s.pop - dt * 3);
      s.tilt = ease(s.tilt, on ? -0.3 : 0.3, 26, dt);
      // the one that hangs goes up into its housing and comes back; it wears the colour of what it brings
      const waits = s.sets === null || on !== s.sets;
      if (s.sets === null) s.key.rotation.x = s.tilt;
      else s.key.position.y = s.y + (s.pop > 0 && !still ? Math.sin(Math.PI * s.pop) * 0.1 : 0);
      const tint = (s.sets ?? on) ? ON : OFF;
      s.led.material.uniforms.uTint.value.copy(tint);
      s.glow.material.uniforms.uTint.value.copy(tint);
      // like the page's buttons under the pointer: close to it, it lights up
      s.near = ease(s.near, Math.hypot(next.gufi.x - s.x, (next.gufi.y + 0.5 - s.y) * 0.7) < 2.8 ? 1 : 0, 7, dt);
      s.glow.material.uniforms.uGain.value = (waits ? 0.8 + s.near * 0.75 : 0.1) + s.pop * 1.6;
      s.led.material.uniforms.uThere.value = waits ? 1 : 0.2;
      s.lamp.color.copy(tint);
      s.lamp.power = (waits ? 0.7 + s.near * 0.6 : 0) + s.pop * 1.5;
    });
    this.phantoms.forEach((p, i) => {
      const solid = next.phantoms[i]?.solid ?? false;
      p.k = p.k < 0 || cut || still ? Number(solid) : ease(p.k, Number(solid), solid ? 24 : 16, dt);
      if (p.bars) {
        const off = 1 - p.k;
        for (const b of p.bars) {
          b.bar.position.set(p.at.x, p.at.y - off * 0.1, b.z + (-1.75 + b.turn * 0.05 - b.z) * off);
          b.bar.rotation.z = (b.turn * Math.PI * off) / 4;
          b.bar.scale.set(1 - off * 0.45, 1 - off * 0.55, 1 - off * 0.88);
          b.edge.material.uniforms.uThere.value = 0.25 + p.k * 0.75;
        }
        return;
      }
      p.body.visible = p.k > 0.03;
      // it snaps in from its middle: solid at once for the eye, as it is for his feet
      p.body.scale.set(0.9 + 0.1 * p.k, Math.max(0.05, p.k), Math.max(0.05, p.k));
      p.edge.material.uniforms.uThere.value = p.k;
    });
  }

  dispose() {
    for (const j of this.junk) j.dispose();
  }
}
