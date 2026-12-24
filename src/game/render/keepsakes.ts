import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { extrasOf } from "./cast";
import { halo } from "./props";
import { FROSTED, LENS } from "./scenery/keepsakes";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const beamFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uTint;
  uniform float uGain, uGathers;
  varying vec2 vUv;
  void main() {
    float side = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float along = mix((1.0 - vUv.x) * (1.0 - vUv.x), 0.3 + 0.7 * vUv.x * vUv.x, uGathers);
    float dust = 0.75 + 0.5 * texture2D(uNoise, vec2(vUv.x * 0.6 - uTime * 0.02, vUv.y * 0.3)).r;
    gl_FragColor = vec4(uTint * smoothstep(0.0, 0.5, side) * along * dust * uGain * uLight, 1.0);
  }`;
// somebody round on the other side of the glass: the nearer to it, the sharper
const paneFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec2 uWho;
  uniform float uNear;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * vec2(${FROSTED.w.toFixed(1)}, ${FROSTED.h.toFixed(1)});
    float grainy = texture2D(uNoise, p * 0.9).r;
    vec2 q = p - vec2(uWho.x, uWho.y + 0.68) + (grainy - 0.5) * 0.16;
    float soft = mix(0.55, 0.24, uNear);
    float body = 1.0 - smoothstep(0.72 - soft, 0.72 + soft, length(q));
    float light = 0.5 + 0.5 * smoothstep(0.0, 1.0, vUv.y);
    vec3 glass = vec3(0.25, 0.27, 0.24) * light * (0.88 + grainy * 0.24);
    vec3 who = vec3(0.4, 0.13, 0.05) * light;
    gl_FragColor = finish(mix(glass, who, body * mix(0.62, 0.95, uNear)), 1.0);
  }`;

const WARM = new THREE.Color("#ffc37a");
const COLD = new THREE.Color("#4a3a2a");
/** How near Gufi has to be for one of the little lights to come on. */
const WAKES = 2.6;

/** What shines or moves in the keepsakes, and the little lights of the way home, that come on one by one as he gets there. */
export class Keepsakes {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly junk: { dispose(): void }[] = [];
  private readonly lights;
  private readonly panes;

  constructor(level: LevelData, private readonly air: AirUniforms) {
    const home = level.sections.find((s) => s.id === "homeward");
    this.lights = extrasOf(level, "lamp").filter((e) => home && e.x >= home.fromX && e.x < home.toX).map((e) => {
      const at = new THREE.Vector3(e.x, e.y + 0.22, -1.7);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), new THREE.MeshBasicMaterial({ color: COLD }));
      const glow = halo(air, "#ffb765", 1.9);
      bulb.position.copy(at);
      glow.position.copy(at).setZ(-1.4);
      const lamp = { position: at.clone().setZ(-1.1), power: 0 };
      this.lamps.push(lamp);
      this.add(bulb, glow);
      return { x: e.x, y: e.y, bulb, glow, lamp, k: 0, on: false };
    });

    for (const e of extrasOf(level, "torch-lit")) {
      this.beam([[e.x + 1.05, e.y + 0.05, -2.2], [e.x + 1.05, e.y + 0.05, -2.6], [e.x + 6.4, e.y + 0.03, -0.4], [e.x + 6.4, e.y + 0.03, -3.4]], "#ffd79a", 0.55, 0);
      this.beam([[e.x + 1.05, e.y + 0.72, -2.4], [e.x + 1.05, e.y + 0.1, -2.4], [e.x + 5.6, e.y + 1.7, -2.4], [e.x + 5.6, e.y - 0.9, -2.4]], "#ffd79a", 0.24, 0);
      this.lamps.push({ position: new THREE.Vector3(e.x + 2.4, e.y + 0.5, -1.7), power: 1.3 });
    }

    // the lamp's light goes into the glass wide and faint and comes out of it gathered, on what was hidden
    for (const e of extrasOf(level, "lens")) {
      const t = level.tokens.reduce((a, b) => (Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b));
      const y = e.y + LENS.y, { z, r } = LENS;
      this.beam([[e.x - 5, y + r * 0.9, z], [e.x - 5, y - r * 0.9, z], [e.x, y + r * 0.86, z], [e.x, y - r * 0.86, z]], "#ffcf94", 0.16, 1);
      this.beam([[e.x, y + r * 0.86, z], [e.x, y - r * 0.86, z], [t.x, t.y + 0.07, -0.4], [t.x, t.y - 0.07, -0.4]], "#ffe0ac", 0.75, 1);
      const spot = halo(air, "#ffdf9e", 1.7);
      spot.position.set(t.x, t.y, -0.35);
      this.add(spot);
      this.lamps.push({ position: new THREE.Vector3(t.x, t.y, 0.4), power: 1.2 });
    }

    this.panes = extrasOf(level, "frosted").map((e) => {
      const who = { value: new THREE.Vector2(1.7, 0) }, near = { value: 0.4 };
      const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: paneFragment, uniforms: { ...air, uWho: who, uNear: near } });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(FROSTED.w, FROSTED.h), m);
      pane.position.set(e.x, e.y + 0.1 + FROSTED.h / 2, FROSTED.z);
      this.add(pane);
      return { x: e.x, y: e.y, who: who.value, near, t: -1 };
    });
  }

  private add(...meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    for (const m of meshes) {
      this.group.add(m);
      this.junk.push(m.geometry, m.material);
    }
  }

  /** Light between two edges: from the first two corners to the last two. `gathers`: 1 when it gets brighter on its way. */
  private beam(corners: number[][], tint: string, gain: number, gathers: number) {
    const g = new THREE.BufferGeometry();
    // in slices: two big triangles would bend the light where they meet
    const at: number[] = [], uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      for (const e of [0, 1]) at.push(...[0, 1, 2].map((a) => THREE.MathUtils.lerp(corners[e][a], corners[e + 2][a], k)));
      uv.push(k, 1, k, 0);
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: beamFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { ...this.air, uTint: { value: new THREE.Color(tint) }, uGain: { value: gain }, uGathers: { value: gathers } },
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 3;
    this.add(mesh);
  }

  draw(view: GameView, time: number, dt: number, still: boolean) {
    const { x, y } = view.gufi;
    for (const l of this.lights) {
      l.on ||= Math.abs(x - l.x) < WAKES && Math.abs(y - l.y) < 3;
      l.k = Math.max(0, Math.min(1, l.k + (l.on ? dt * 1.8 : 0)));
      // it catches, falters, and holds
      const k = still || l.k >= 1 ? l.k : l.k * (0.7 + 0.3 * Math.sin(l.k * 21));
      l.bulb.material.color.copy(COLD).lerp(WARM, k);
      l.glow.visible = k > 0.01;
      l.glow.material.uniforms.uGain.value = k;
      l.lamp.power = k * 1.9;
    }
    for (const p of this.panes) {
      const off = Math.abs(x - p.x);
      if (off > 26) continue;
      if (p.t >= 0 || (off < 3.4 && Math.abs(y - p.y) < 3)) p.t = Math.max(0, p.t) + dt;
      // busy with something on the other side; then he hears, comes close to the glass, and goes
      const { t } = p;
      const gone = Math.max(0, t - 1.5);
      p.who.set(1.7 + (t < 0 && !still ? Math.sin(time * 0.9) * 0.22 : 0) + (still ? 0 : gone * gone * 3.4), still ? 0 : gone > 0 ? Math.abs(Math.sin(gone * 9)) * 0.3 : t > 0.3 && t < 0.7 ? Math.sin(((t - 0.3) / 0.4) * Math.PI) * 0.25 : 0);
      p.near.value += ((t > 0.5 && t < 1.7 ? 1 : 0.35) - p.near.value) * Math.min(1, dt * 5);
    }
  }

  dispose() {
    for (const j of this.junk) j.dispose();
  }
}
