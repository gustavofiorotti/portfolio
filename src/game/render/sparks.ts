import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder } from "./builder";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { ease } from "./spring";

const arcVertex = /* glsl */ `
  attribute vec3 aArc; // position along, side of the ribbon, which arc
  uniform float uTime, uSpan, uRise, uOn;
  varying float vSide;
  float h(float n) { return fract(sin(n * 91.345) * 47453.5); }
  float path(float i, float frame) {
    float k = i / 12.0;
    return (h(i + aArc.z * 31.0 + frame * 7.0) - 0.5) * 0.42 * sin(k * 3.1416) + sin(k * 3.1416) * uRise * (0.45 + 0.55 * h(aArc.z + frame));
  }
  void main() {
    float frame = floor(uTime * 22.0 + aArc.z * 0.37);
    float k = aArc.x / 12.0;
    vec3 p = vec3((k - 0.5) * uSpan * (0.6 + 0.4 * h(aArc.z * 3.0 + frame)), path(aArc.x, frame), (aArc.z - 1.0) * 0.18);
    p.y += aArc.y * 0.035 * uOn;
    vSide = aArc.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const arcFragment = /* glsl */ `
  uniform float uOn, uLight;
  varying float vSide;
  void main() {
    float core = 1.0 - abs(vSide);
    gl_FragColor = vec4((vec3(0.45, 0.72, 1.0) * core + vec3(1.0) * core * core * core) * uOn * uLight, 1.0);
  }`;

/** A torn cable spitting electricity over a stretch of floor. */
export class Sparks {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly items;
  private readonly arc: THREE.BufferGeometry;

  constructor(private readonly level: LevelData, world: THREE.Material, private readonly air: AirUniforms) {
    const data: number[] = [];
    const index: number[] = [];
    for (let a = 0; a < 3; a++) {
      const base = data.length / 3;
      for (let i = 0; i <= 12; i++) data.push(i, -1, a, i, 1, a);
      for (let i = 0; i < 12; i++) index.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
    }
    this.arc = new THREE.BufferGeometry();
    this.arc.setAttribute("position", new THREE.BufferAttribute(new Float32Array(data.length), 3));
    this.arc.setAttribute("aArc", new THREE.Float32BufferAttribute(data, 3));
    this.arc.setIndex(index);

    this.items = level.hazards.map((h, i) => {
      if (h.kind !== "sparks") return null;
      const x = h.x + h.w / 2;
      const material = new THREE.ShaderMaterial({
        vertexShader: arcVertex,
        fragmentShader: arcFragment,
        uniforms: { uTime: air.uTime, uLight: air.uLight, uSpan: { value: h.w }, uRise: { value: Math.min(h.h, 0.9) }, uOn: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const arcs = new THREE.Mesh(this.arc, material);
      arcs.position.set(x, h.y + 0.05, 0.1);
      arcs.frustumCulled = false;
      arcs.renderOrder = 4;
      const glow = halo(air, "#7fb4ff", 1.9);
      glow.position.set(x, h.y + 0.3, 0);

      // two bare terminals sticking out of the floor, and the cable that fed them
      const b = new Builder();
      const metal = { color: "#7a6242", shine: 0.8, wear: 0.8 };
      const black = { color: "#141316", wear: 0.4 };
      for (const e of [h.x + 0.05, h.x + h.w - 0.05]) {
        b.cylinder(0.11, 0.07, black, { x: e, y: h.y + 0.02, z: 0 });
        b.cylinder(0.035, 0.2, metal, { x: e, y: h.y + 0.1, z: 0 }, 0.05, 10);
      }
      b.cable([h.x, h.y + 0.03, -0.5], [h.x + h.w, h.y + 0.03, -0.7], -0.05, 0.045, black, 10);
      const base = new THREE.Mesh(b.build(), world);
      this.group.add(base, arcs, glow);
      const lamp = { position: new THREE.Vector3(x, h.y + 0.55, 0.3), power: 0 };
      this.lamps.push(lamp);
      return { i, x, y: h.y, w: h.w, arcs, glow, base, lamp, on: 0, next: 0 };
    });
  }

  draw(next: GameView, time: number, dt: number, puffs: Puffs, still: boolean) {
    for (const it of this.items) {
      if (!it) continue;
      const active = next.hazards[it.i]?.active ?? false;
      it.on = ease(it.on, active ? 1 : 0, active ? 40 : 12, dt);
      // steady with reduced motion: no strobing
      const flicker = still ? 0.8 : 0.65 + 0.35 * Math.sin(time * 61) * Math.sin(time * 37 + 1);
      it.arcs.visible = it.on > 0.03;
      it.arcs.material.uniforms.uOn.value = it.on;
      it.lamp.power = it.on * flicker;
      // the terminals stay faintly charged when off, so the danger is never invisible
      it.glow.material.uniforms.uGain.value = it.on * flicker * 0.9 + 0.1;
      if (active && !still && time > it.next) {
        it.next = time + 0.09;
        puffs.sparks(time, it.x + (Math.random() - 0.5) * it.w, it.y + 0.15, 2, 2.4);
      }
    }
  }

  dispose() {
    this.arc.dispose();
    for (const it of this.items) {
      if (!it) continue;
      it.arcs.material.dispose();
      it.glow.geometry.dispose();
      it.glow.material.dispose();
      it.base.geometry.dispose();
    }
  }
}
