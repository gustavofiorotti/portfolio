import * as THREE from "three";
import { BITES, mouthfuls, POUR_FLIES, RAISED, reunionOf, toMouth } from "../core/reunion";
import type { GameView, LevelData, Rect } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import type { Puffs } from "./particles";
import { Rebirth } from "./rebirth";
import { CASTS } from "./shadow";
import { zero } from "./sign";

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
  // what was in it, printed
  starMark(b, w * 0.15, PRINT, { x: w * 0.3, y: h * 0.3, z: d / 2 + 0.004 });
  return b.build();
}

const KEY = { color: "#7d8288", shine: 0.35, wear: 0.6 };
const KEY_TOP = { color: "#9ba0a5", shine: 0.45, wear: 0.4 };
const INK = { color: "#22252a", wear: 0.3 };

/** A key lost from some giant keyboard: a wide skirt, a dished top and an arrow on the front. */
function keycap(w: number, h: number): THREE.BufferGeometry {
  const b = new Builder();
  const d = Math.min(w, 1.3);
  b.slab(w, h * 0.42, d, 0.05, KEY, { x: w / 2, y: h * 0.21 });
  b.slab(w * 0.94, h * 0.4, d * 0.94, 0.06, KEY, { x: w / 2, y: h * 0.58 });
  b.slab(w * 0.88, h * 0.24, d * 0.88, 0.07, KEY_TOP, { x: w / 2, y: h * 0.88 });
  const arrow = new THREE.Shape();
  const u = w * 0.17;
  arrow.moveTo(-u * 1.2, -u * 0.32).lineTo(0, -u * 0.32).lineTo(0, -u).lineTo(u * 1.25, 0).lineTo(0, u).lineTo(0, u * 0.32).lineTo(-u * 1.2, u * 0.32);
  b.extrude(arrow, 0.014, INK, { x: w / 2, y: h * 0.5, z: d * 0.47 + 0.012 });
  return b.build();
}

const FRAME = { color: "#5b646c", shine: 0.4, wear: 0.8 };
const PANE = { color: "#39434b", shine: 0.6, wear: 0.4 };
const LINE = { color: "#8d979e", wear: 0.5 };

/** A project card folded into a box: a picture, two lines of text and a button. */
function cardBox(w: number, h: number): THREE.BufferGeometry {
  const b = new Builder();
  const d = Math.min(w, 1.3);
  b.slab(w, h, d, 0.07, FRAME, { x: w / 2, y: h / 2 });
  const z = d / 2 + 0.008;
  b.slab(w * 0.8, h * 0.42, 0.02, 0.04, PANE, { x: w / 2, y: h * 0.68, z });
  b.slab(w * 0.62, h * 0.05, 0.016, 0.02, LINE, { x: w * 0.41, y: h * 0.37, z });
  b.slab(w * 0.44, h * 0.05, 0.016, 0.02, LINE, { x: w * 0.32, y: h * 0.27, z });
  b.slab(w * 0.28, h * 0.1, 0.024, h * 0.045, { color: "#a8372f", wear: 0.5 }, { x: w * 0.24, y: h * 0.13, z });
  return b.build();
}

/** No two crates in a row look the same. */
const KINDS = [crate, keycap, cardBox];

const inside = (f: Rect, x: number, y: number) => x > f.x && x < f.x + f.w && y > f.y + 0.05 && y <= f.y + f.h + 0.01;

export class Boxes {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.Mesh[] = [];
  private readonly back: Rebirth[] = [];
  constructor(private readonly level: LevelData, material: THREE.Material) {
    let plain = 0;
    for (const s of level.boxes) {
      const m = new THREE.Mesh((s.look === "zero" ? zero : KINDS[plain++ % KINDS.length])(s.w, s.h), material);
      m.layers.enable(CASTS);
      this.meshes.push(m);
      this.back.push(new Rebirth());
      this.group.add(m);
    }
  }
  /** The one drawn as the 0 of the sign. */
  get zero(): THREE.Object3D | undefined {
    return this.meshes[this.level.boxes.findIndex((b) => b.look === "zero")];
  }
  private readonly loose: number[] = [];
  /** Where one has just gone from, back to its place, in this very frame. */
  readonly left: { x: number; y: number }[] = [];
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean, dt: number, still: boolean) {
    this.left.length = 0;
    this.meshes.forEach((m, i) => {
      const b = next.boxes[i];
      if (!b) return;
      let a = cut ? b : (prev.boxes[i] ?? b);
      // lost down a hole and back where it started: no lift goes that far in one step
      if (Math.hypot(b.x - a.x, b.y - a.y) > 1.5) {
        this.left.push({ x: a.x + this.level.boxes[i].w / 2, y: a.y });
        a = b;
        this.back[i].begin();
      }
      m.position.set(a.x + (b.x - a.x) * alpha, a.y + (b.y - a.y) * alpha, 0);
      const { w, h } = this.level.boxes[i];
      this.back[i].apply(m, { x: w / 2, y: h / 2 }, dt, still);
      // held up by the wind it is never quite still
      const blown = !still && next.fans.some((f, k) => f.active && inside(this.level.fans[k], b.x + w / 2, b.y));
      const k = (this.loose[i] = (this.loose[i] ?? 0) + ((blown ? 1 : 0) - (this.loose[i] ?? 0)) * Math.min(1, dt * 5));
      if (k < 0.004) return void (m.rotation.z = 0);
      const turn = Math.sin(next.time * 5.2 + i) * 0.035 * k;
      m.rotation.z = turn;
      m.position.x += Math.sin(turn) * h * 0.5;
      m.position.y += (0.03 + Math.sin(next.time * 7.1) * 0.02) * k;
    });
  }
  dispose() {
    for (const m of this.meshes) m.geometry.dispose();
  }
}

const haloVertex = /* glsl */ `
  uniform float uFlat; // 1: lies the way its mesh does instead of facing the camera
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    c.xy += position.xy * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * (uFlat > 0.5 ? viewMatrix * modelMatrix * vec4(position, 1.0) : c);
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
    uniforms: { ...air, uTint: { value: new THREE.Color(color) }, uGain: { value: 1 }, uFlat: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  mesh.scale.setScalar(size);
  mesh.renderOrder = 3;
  return mesh;
}

const CLAY: Paint = { color: "#d97757", glow: 0.75, shine: 0.3, wear: 0.15 };

/** One arm of the token's star, pointing up: thin at the heart, round and full at the tip. In units of its reach. */
export const ARM: [number, number][] = [[0.03, 0.08], [0.045, 0.45], [0.064, 0.82], [0.06, 0.93], [0.035, 0.985], [0, 1]];
export const ARMS = 8;

/** The token: the little star that turns in the terminal while Claude Code thinks, drawn by us and given a body. */
function star(): THREE.BufferGeometry {
  const reach = 0.36;
  const arm = new THREE.Shape([...ARM, ...ARM.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])].map(([x, y]) => new THREE.Vector2(x * reach, y * reach)));
  const b = new Builder();
  for (let i = 0; i < ARMS; i++) b.extrude(arm, 0.07, CLAY, { rz: (i / ARMS) * Math.PI * 2 });
  b.cylinder(0.06, 0.13, CLAY, { rx: Math.PI / 2 }, 0.06, 16);
  return b.build();
}

/** The token's star as a printed or pressed mark, `r` tall from its heart, on something facing us. */
export function starMark(b: Builder, r: number, paint: Paint, at: { x: number; y: number; z: number; rx?: number }, turn = 0) {
  const arm = new THREE.Shape([...ARM, ...ARM.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])].map(([x, y]) => new THREE.Vector2(x, y)));
  // flat: it is ink, and it is on dozens of things
  const flat = new THREE.ShapeGeometry(arm, 1).translate(0, 0, 0.12);
  for (let i = 0; i < ARMS; i++) b.add(flat.clone(), paint, { ...at, rz: turn + (i / ARMS) * Math.PI * 2, s: r });
}

const TAKE = 0.55; // seconds a taken token flies to Gufi

/**
 * What Gufi brought: a star for each token taken. Poured into Bobby's bowl one by one; then he picks
 * them out again, holds each before his mouth and bites it away, with crumbs; what is left after a few
 * he tips in all at once.
 */
export class Meal {
  readonly group = new THREE.Group();
  private readonly geometry = star();
  /** Bites already heard of, token by token: each one drops its crumbs once. */
  private readonly bitten: number[];
  /** Behind the one he holds: it is of his own colour, and would be lost on his fur. */
  private readonly shine: ReturnType<typeof halo>;
  constructor(private readonly at: THREE.Vector3, private readonly mouth: THREE.Vector3, count: number, material: THREE.Material, air: AirUniforms) {
    for (let i = 0; i < count; i++) this.group.add(new THREE.Mesh(this.geometry, material));
    this.bitten = new Array(count).fill(0);
    this.shine = halo(air, "#ffe6b8", 1);
    this.shine.material.uniforms.uGain.value = 0.85;
    this.shine.visible = false;
    this.group.add(this.shine);
  }
  draw(view: GameView, from: THREE.Vector3, puffs: Puffs, time: number, still: boolean) {
    const n = view.tokens.filter((t) => t.taken).length;
    const { since } = view.bobby;
    const r = reunionOf(n);
    const eats = mouthfuls(n);
    const { lerp } = THREE.MathUtils;
    this.shine.visible = false;
    this.group.children.slice(0, -1).forEach((m, i) => {
      const k = (since - r.pour - i * r.gap) / POUR_FLIES;
      m.visible = since >= 0 && i < n && k > 0;
      if (!m.visible) return void (this.bitten[i] = 0);
      const a = i * 2.4, e = Math.min(1, k);
      const slot = { x: this.at.x + Math.cos(a) * 0.17, y: this.at.y + 0.13 + (i % 9) * 0.03, z: this.at.z + Math.sin(a) * 0.13 };
      // out of his fur, up over the rim, and in; it settles with a small bounce
      const settle = k > 1 && k < 1.5 ? Math.sin((k - 1) * 2 * Math.PI) * 0.05 : 0;
      m.position.set(lerp(from.x, slot.x, e), lerp(from.y, slot.y, e * e) + Math.sin(e * Math.PI) * 0.75 + settle, lerp(0.3, slot.z, e));
      m.rotation.set(lerp(0.25, -1.1 + (i % 2) * 0.5, e), a + (1 - e) * 7, 0);
      m.scale.setScalar(lerp(0.25, 0.62, Math.min(1, e * 2.5)) + Math.sin(e * Math.PI) * 0.18);

      // the last one in is on top: the first to go
      const { at, held } = eats[n - 1 - i];
      const t = since - r.eat - at;
      if (t < 0) return;
      const there = toMouth(held);
      const bites = t < there ? 0 : held ? BITES.filter((b) => t >= there + b).length : BITES.length;
      if (bites > this.bitten[i] && !still) puffs.crumbs(time, this.mouth.x, this.mouth.y - 0.05, this.mouth.z + 0.2, held ? 9 : 4);
      this.bitten[i] = bites;
      if (bites === BITES.length) return void (m.visible = false);
      const { smoothstep } = THREE.MathUtils;
      // up over his head, whole, for a moment; then to his mouth, where every bite takes a third of it
      const lift = held ? smoothstep(t, 0, RAISED[0]) : 0;
      const down = smoothstep(t, held ? RAISED[1] : 0, there);
      const high = { x: this.mouth.x - 0.12, y: this.mouth.y + 1.15, z: this.mouth.z };
      const pushed = bites ? Math.max(0, 0.09 - (t - there - BITES[bites - 1])) * 1.4 : 0;
      m.position.set(
        lerp(lerp(slot.x, high.x, lift), this.mouth.x, down),
        lerp(lerp(slot.y, high.y, lift), this.mouth.y, down) + (held ? 0 : Math.sin(down * Math.PI) * 0.7),
        lerp(lerp(slot.z, high.z, lift) + Math.sin(lift * Math.PI) * 0.5, this.mouth.z + 0.26, down) - pushed,
      );
      const flat = Math.max(lift, down);
      m.rotation.set(lerp(m.rotation.x, 0.1, flat), lerp(m.rotation.y, 0.25, flat), t * (held ? 0.5 : 6));
      m.scale.setScalar(lerp(0.62, [1, 0.68, 0.38][bites], flat) * (held ? 1 : 0.8));
      if (held) {
        this.shine.visible = true;
        this.shine.position.copy(m.position).setZ(m.position.z - 0.12);
        this.shine.scale.setScalar(m.scale.x * 0.95);
      }
    });
  }
  dispose() {
    this.geometry.dispose();
    this.shine.geometry.dispose();
    this.shine.material.dispose();
  }
}

export class Tokens {
  readonly group = new THREE.Group();
  /** Set when a token was just taken: sparkle there. */
  taken: THREE.Vector3 | null = null;
  private readonly items;
  private readonly geometry = star();
  constructor(level: LevelData, material: THREE.Material, air: AirUniforms) {
    this.items = level.tokens.map((t) => {
      const mesh = new THREE.Mesh(this.geometry, material);
      const glow = halo(air, "#ff8a5c", 0.9);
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
      // a tall screen shows floors he is not on yet: what waits there does not give itself away
      it.mesh.visible = it.glow.visible = k < 1 && Math.abs(it.y - to.y) < 7.5;
      if (k >= 1) return;
      const bob = still ? 0 : Math.sin(time * 1.7 + i * 2.1) * 0.06;
      // a little hop up, then into his fur
      const pull = k * k * k;
      it.mesh.position.set(it.x + (to.x - it.x) * pull, it.y + bob + Math.sin(k * Math.PI) * 0.45 + (to.y - it.y) * pull, 0);
      it.mesh.rotation.set(0.25, still ? 0.5 : Math.sin(time * 0.7 + i * 1.7) * 0.18 + k * 4, 0.38);
      it.mesh.scale.setScalar((1 + Math.sin(k * Math.PI) * 0.25) * (1 - k * k * 0.85));
      it.glow.position.copy(it.mesh.position);
      it.glow.material.uniforms.uGain.value = (0.42 + (still ? 0 : Math.sin(time * 2.3 + i) * 0.12)) * (1 + Math.sin(k * Math.PI) * 1.4) * (1 - k);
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
