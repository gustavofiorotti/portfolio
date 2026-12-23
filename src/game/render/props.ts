import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder } from "./builder";
import { CASTS } from "./shadow";

const CARD = { color: "#a07a52", wear: 0.9 };
const EDGE = { color: "#80603f", wear: 0.8 };
const TAPE = { color: "#c9b48e", shine: 0.4, wear: 0.3 };
const PRINT = { color: "#4a3422", wear: 0.5 };

/** The crate Gufi pushes: a sealed delivery box, warm enough to read as useful in the grey. */
function crate(w: number, h: number): THREE.BufferGeometry {
  const b = new Builder();
  const d = Math.min(w, 1.3);
  b.slab(w, h, d, 0.05, CARD, { x: w / 2, y: h / 2 });
  // flaps, tape over the seam and down the front, corners
  b.block(0.02, h - 0.012, 0, w - 0.04, 0.02, d - 0.06, EDGE);
  b.block(w * 0.4, h - 0.004, 0, w * 0.2, 0.02, d - 0.02, TAPE);
  b.block(w * 0.4, h * 0.68, d / 2 + 0.004, w * 0.2, h * 0.32, 0.014, TAPE);
  for (const x of [0.02, w - 0.09]) b.block(x, 0.03, d / 2 + 0.002, 0.07, h - 0.06, 0.012, EDGE);
  // a printed kibble mark: bowl and three grains
  const z = d / 2 + 0.008;
  b.slab(w * 0.3, h * 0.11, 0.012, h * 0.05, PRINT, { x: w * 0.3, y: h * 0.24, z });
  for (const i of [-1, 0, 1]) b.add(new THREE.CylinderGeometry(w * 0.036, w * 0.036, 0.012, 12), PRINT, { x: w * 0.3 + i * w * 0.095, y: h * (i ? 0.37 : 0.42), z, rx: Math.PI / 2 });
  return b.build();
}

export class Boxes {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.Mesh[] = [];
  constructor(level: LevelData, material: THREE.Material) {
    for (const s of level.boxes) {
      const m = new THREE.Mesh(crate(s.w, s.h), material);
      m.layers.enable(CASTS);
      this.meshes.push(m);
      this.group.add(m);
    }
  }
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean) {
    this.meshes.forEach((m, i) => {
      const b = next.boxes[i];
      if (!b) return;
      const a = cut ? b : (prev.boxes[i] ?? b);
      m.position.set(a.x + (b.x - a.x) * alpha, a.y + (b.y - a.y) * alpha, 0);
    });
  }
  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
  }
}

const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    c.xy += position.xy * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * c;
  }`;
const haloFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uTint;
  uniform float uGain;
  varying vec2 vUv;
  void main() {
    float r = length(vUv), k = max(0.0, 1.0 - r);
    vec3 c = uTint * uGain * (k * k * k * 0.42) * uLight;
    gl_FragColor = vec4(pow(c, vec3(0.6)) * k, 1.0);
  }`;

/** Additive glow facing the camera. */
export function halo(air: AirUniforms, color: string, size: number): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({
    vertexShader: haloVertex,
    fragmentShader: haloFragment,
    uniforms: { ...air, uTint: { value: new THREE.Color(color) }, uGain: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  mesh.scale.setScalar(size);
  mesh.renderOrder = 3;
  return mesh;
}

/** A grain of kibble: a fat ring with a nibbled edge, glowing like something kept warm. */
function kibble(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 0.17 + Math.cos(a * 9) * 0.007;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(r, 0);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.068, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return new Builder().extrude(shape, 0.08, { color: "#d9812f", glow: 0.42, wear: 0.5 }, {}).build();
}

const TAKE = 0.55; // seconds a taken token flies to Gufi

/** What Gufi brought, poured into Bobby's bowl: a grain for each token taken. */
export class Meal {
  readonly group = new THREE.Group();
  private readonly geometry = kibble();
  constructor(at: THREE.Vector3, count: number, material: THREE.Material) {
    this.group.position.copy(at);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geometry, material);
      const a = i * 2.4;
      m.position.set(Math.cos(a) * 0.17, 0.13 + (i % 3) * 0.055, Math.sin(a) * 0.13);
      m.rotation.set(-1.1 + (i % 2) * 0.5, a, 0);
      m.visible = false;
      this.group.add(m);
    }
  }
  show(count: number) {
    this.group.children.forEach((m, i) => (m.visible = i < count));
  }
  dispose() {
    this.geometry.dispose();
  }
}

export class Tokens {
  readonly group = new THREE.Group();
  /** Set when a token was just taken: sparkle there. */
  taken: THREE.Vector3 | null = null;
  private readonly items;
  private readonly geometry = kibble();
  constructor(level: LevelData, material: THREE.Material, air: AirUniforms) {
    this.items = level.tokens.map((t) => {
      const mesh = new THREE.Mesh(this.geometry, material);
      const glow = halo(air, "#ff9d45", 0.85);
      this.group.add(mesh, glow);
      return { x: t.x, y: t.y, mesh, glow, taken: false, since: 0 };
    });
  }
  draw(next: GameView, time: number, dt: number, to: THREE.Vector3, still: boolean) {
    this.taken = null;
    this.items.forEach((it, i) => {
      const taken = next.tokens[i]?.taken ?? false;
      if (taken && !it.taken) {
        it.since = 0;
        this.taken = it.mesh.position;
      }
      it.taken = taken;
      it.since += dt;
      const k = taken ? Math.min(1, it.since / TAKE) : 0;
      it.mesh.visible = it.glow.visible = k < 1;
      if (k >= 1) return;
      const bob = still ? 0 : Math.sin(time * 1.7 + i * 2.1) * 0.06;
      // a little hop up, then into his fur
      const pull = k * k * k;
      it.mesh.position.set(it.x + (to.x - it.x) * pull, it.y + bob + Math.sin(k * Math.PI) * 0.45 + (to.y - it.y) * pull, 0);
      it.mesh.rotation.set(0.25, still ? 0.5 : Math.sin(time * 1.1 + i * 1.7) * 0.75 + k * 9, 0.2);
      it.mesh.scale.setScalar(1 - k * k * 0.85);
      it.glow.position.copy(it.mesh.position);
      it.glow.material.uniforms.uGain.value = (0.75 + (still ? 0 : Math.sin(time * 2.3 + i) * 0.12)) * (1 + Math.sin(k * Math.PI) * 1.4) * (1 - k);
    });
  }
  /** The nearest token still there, for the lamp it carries. */
  nearest(x: number): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null;
    let d = 9;
    for (const it of this.items) {
      const g = Math.abs(it.x - x);
      if (!it.taken && g < d) [best, d] = [it.mesh.position, g];
    }
    return best;
  }
  dispose() {
    this.geometry.dispose();
    for (const it of this.items) {
      it.glow.geometry.dispose();
      it.glow.material.dispose();
    }
  }
}
