import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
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

/** Wall switches like the one Bobby broke, and the platforms their circuits bring in and out. */
export class Circuits {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number; color: THREE.Color }[] = [];
  private readonly switches;
  private readonly phantoms;
  private readonly junk: { dispose(): void }[] = [];

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.switches = level.switches.map((s) => {
      const x = s.x + s.w / 2;
      const y = s.y + s.h / 2;
      const h = Math.max(s.h, 0.9);
      const w = h * 0.66;
      const plate = new Builder();
      plate.slab(w, h, 0.12, 0.12, { color: "#c9c4b8", shine: 0.5, wear: 0.35 }, { x, y, z: -0.62 });
      plate.slab(w * 0.56, h * 0.64, 0.05, 0.05, { color: "#2a2724", wear: 0.3 }, { x, y, z: -0.55 });
      // a post, so it stands on its own wherever the level puts it
      plate.block(x - 0.07, s.y - 0.4, -0.78, 0.14, h + 0.4, 0.14, { color: "#25282b", shine: 0.4, wear: 0.6 });
      const base = new THREE.Mesh(plate.build(), world);
      base.layers.enable(CASTS);
      const key = new THREE.Mesh(new Builder().slab(w * 0.48, h * 0.56, 0.12, 0.04, { color: "#dcd7cb", shine: 0.6, wear: 0.25 }, {}).build(), world);
      key.position.set(x, y, -0.5);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowing(air, OFF));
      led.position.set(x, y + h * 0.41, -0.52);
      const glow = halo(air, "#ffffff", 0.95);
      glow.position.set(x, y + h * 0.2, -0.35);
      this.group.add(base, key, led, glow);
      this.junk.push(base.geometry, key.geometry, led.geometry, led.material, glow.geometry, glow.material);
      const lamp = { position: new THREE.Vector3(x, y, 0.5), power: 0.7, color: new THREE.Color() };
      this.lamps.push(lamp);
      return { key, led, glow, lamp, tilt: 0, pop: 0, was: false };
    });

    this.phantoms = level.phantoms.map((p) => {
      const tint = p.when ? ON : OFF;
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
      return { body, edge, k: -1 };
    });
  }

  draw(next: GameView, cut: boolean, dt: number, still: boolean) {
    this.switches.forEach((s, i) => {
      const on = next.switches[i]?.on ?? false;
      if (on !== s.was && !cut) s.pop = 1;
      s.was = on;
      s.pop = Math.max(0, s.pop - dt * 3);
      s.tilt = ease(s.tilt, on ? -0.3 : 0.3, 26, dt);
      s.key.rotation.x = s.tilt;
      const tint = on ? ON : OFF;
      s.led.material.uniforms.uTint.value.copy(tint);
      s.glow.material.uniforms.uTint.value.copy(tint);
      s.glow.material.uniforms.uGain.value = 0.8 + s.pop * 1.6;
      s.lamp.color.copy(tint);
      s.lamp.power = 0.7 + s.pop * 1.5;
    });
    this.phantoms.forEach((p, i) => {
      const solid = next.phantoms[i]?.solid ?? false;
      p.k = p.k < 0 || cut || still ? Number(solid) : ease(p.k, Number(solid), solid ? 24 : 16, dt);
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
