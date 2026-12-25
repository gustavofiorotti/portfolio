import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import type { AirUniforms } from "./air";
import { Builder } from "./builder";
import type { Puffs } from "./particles";
import { halo } from "./props";
import { ease } from "./spring";

/** From this height on it is a curtain hanging from above; below it, arcs that hop along the floor. */
const CURTAIN = 1.2;
const BOLTS = 5;

const arcVertex = /* glsl */ `
  #define BOLTS ${BOLTS}
  attribute vec3 aArc; // position along, side of the ribbon, which arc
  uniform float uTime, uSpan, uRise, uOn, uCurtain;
  varying float vSide;
  float h(float n) { return fract(sin(n * 91.345) * 47453.5); }
  void main() {
    float frame = floor(uTime * 22.0 + aArc.z * 0.37);
    float k = aArc.x / 12.0;
    // from the torn cable overhead down to the floor, each bolt wandering along the stretch: a
    // curtain as tall as it is deadly, so nobody tries to jump it
    float foot = (h(aArc.z * 3.0 + floor(uTime * 5.0 + aArc.z)) - 0.5) * uSpan;
    float top = (aArc.z / float(BOLTS - 1) - 0.5) * uSpan * 0.55;
    float sway = (h(aArc.x + aArc.z * 31.0 + frame * 7.0) - 0.5) * 0.46 * sin(k * 3.1416);
    vec3 p = vec3(mix(top, foot, k * k) + sway, uRise * (1.0 - k), (aArc.z / float(BOLTS - 1) - 0.5) * 0.4);
    p.x += aArc.y * mix(0.05, 0.028, k) * uOn;
    if (uCurtain < 0.5) {
      // low: it leaps from one terminal to the other and never rises above what it can hurt
      float n = h(aArc.x + aArc.z * 31.0 + frame * 7.0);
      p = vec3((k - 0.5) * uSpan, sin(k * 3.1416) * uRise * (0.25 + 0.75 * h(aArc.z + frame)) * (0.75 + 0.25 * n), (aArc.z / float(BOLTS - 1) - 0.5) * 0.5);
      p.y += aArc.y * 0.03 * uOn;
    }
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
    for (let a = 0; a < BOLTS; a++) {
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
        uniforms: { uTime: air.uTime, uLight: air.uLight, uSpan: { value: h.w }, uRise: { value: h.h }, uCurtain: { value: h.h > CURTAIN ? 1 : 0 }, uOn: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const arcs = new THREE.Mesh(this.arc, material);
      arcs.position.set(x, h.y + 0.05, 0.1);
      arcs.frustumCulled = false;
      arcs.renderOrder = 4;
      const tall = h.h > CURTAIN;
      const glow = halo(air, "#7fb4ff", tall ? h.h * 1.1 : 1.3);
      glow.position.set(x, h.y + h.h * 0.5, 0);

      // two bare terminals sticking out of the floor, and the cable that fed them
      const b = new Builder();
      const metal = { color: "#7a6242", shine: 0.8, wear: 0.8 };
      const black = { color: "#141316", wear: 0.4 };
      for (const e of [h.x + 0.05, h.x + h.w - 0.05]) {
        b.cylinder(0.11, 0.07, black, { x: e, y: h.y + 0.02, z: 0 });
        b.cylinder(0.035, 0.2, metal, { x: e, y: h.y + 0.1, z: 0 }, 0.05, 10);
      }
      b.cable([h.x, h.y + 0.03, -0.5], [h.x + h.w, h.y + 0.03, -0.7], -0.05, 0.045, black, 10);
      if (tall) {
        // overhead, where it comes from: a broken lamp rail on two torn cables, with bare contacts
        const y = h.y + h.h;
        b.slab(h.w * 0.75, 0.12, 0.34, 0.04, black, { x, y: y + 0.1 });
        for (let k = 0; k < BOLTS; k++) b.cylinder(0.03, 0.12, metal, { x: x + (k / (BOLTS - 1) - 0.5) * h.w * 0.55, y: y - 0.02, z: (k / (BOLTS - 1) - 0.5) * 0.3 }, 0.045, 8);
        for (const e of [-1, 1]) b.cable([x + e * h.w * 0.3, y + 0.14, 0], [x + e * h.w * 0.75, y + 7, -0.8], 0.5, 0.04, black, 12);
      }
      const base = new THREE.Mesh(b.build(), world);
      this.group.add(base, arcs, glow);
      const lamp = { position: new THREE.Vector3(x, h.y + h.h * 0.45 + 0.2, 0.4), power: 0 };
      this.lamps.push(lamp);
      return { i, x, y: h.y, w: h.w, h: tall ? h.h : 0.12, arcs, glow, base, lamp, on: 0, next: 0 };
    });
  }

  /** Leaves out the bolts that are not between these two x: they are bent in the shader, so nobody else can tell. */
  only(from: number, to: number) {
    for (const it of this.items) if (it && (it.x + it.w < from || it.x - it.w > to)) it.arcs.visible = it.glow.visible = false;
  }

  draw(next: GameView, time: number, dt: number, puffs: Puffs, still: boolean) {
    for (const it of this.items) {
      if (!it) continue;
      const active = next.hazards[it.i]?.active ?? false;
      it.on = ease(it.on, active ? 1 : 0, active ? 40 : 12, dt);
      // steady with reduced motion: no strobing
      const flicker = still ? 0.8 : 0.65 + 0.35 * Math.sin(time * 61) * Math.sin(time * 37 + 1);
      // far under his floor all is dark (air.ts, sunk): their light does not give away what is down there
      const deep = it.glow.material.uniforms.uFloor.value - it.y > 7.5;
      it.arcs.visible = it.on > 0.03 && !deep;
      it.glow.visible = !deep;
      it.arcs.material.uniforms.uOn.value = it.on;
      it.lamp.power = it.on * flicker;
      // the terminals stay faintly charged when off, so the danger is never invisible
      it.glow.material.uniforms.uGain.value = it.on * flicker * 0.9 + 0.1;
      if (active && !still && time > it.next) {
        it.next = time + 0.09;
        puffs.sparks(time, it.x + (Math.random() - 0.5) * it.w, it.y + (Math.random() < 0.6 ? 0.12 : it.h), 2, 2.4);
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
