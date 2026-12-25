import * as THREE from "three";
import type { GameView, LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder, type Paint } from "./builder";
import { CASTS } from "./shadow";
import { ease } from "./spring";

const IRON: Paint = { color: "#3a3e42", shine: 0.6, wear: 0.8 };
const BLACK: Paint = { color: "#141619", wear: 0.4 };
const BRASS: Paint = { color: "#8f6e3d", shine: 0.9, wear: 0.7 };

const windVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const windFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uOn, uTall, uSeed;
  varying vec2 vUv;
  varying vec3 vP;
  void main() {
    float y = vUv.y * uTall;
    // long threads of warm dust going up, faster in the middle
    vec2 q = vec2(vP.x * 0.55 + sin(y * 0.7 + uTime * 1.3 + uSeed) * 0.05 + uSeed, y * 0.05 - uTime * 0.55);
    float thread = smoothstep(0.52, 0.85, texture2D(uNoise, q).r);
    float body = texture2D(uNoise, vec2(vP.x * 0.12 + uSeed, y * 0.04 - uTime * 0.2)).g;
    float side = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float ends = smoothstep(1.0, 0.7, vUv.y) * smoothstep(0.0, 0.03, vUv.y);
    float a = (thread * 0.42 + body * 0.17) * side * ends * uOn;
    vec3 warm = mix(vec3(1.0, 0.72, 0.42), uHigh * 1.6 + 0.1, smoothstep(0.0, 0.8, vUv.y));
    gl_FragColor = vec4(warm * a * uLight * spared(gl_FragCoord.xy / uView), 1.0);
  }`;

/** A grate in the floor and the warm air that comes up through it. */
export class Fans {
  readonly group = new THREE.Group();
  readonly lamps: { position: THREE.Vector3; power: number }[] = [];
  private readonly items;
  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.items = level.fans.map((f, n) => {
      const x = f.x + f.w / 2;
      const b = new Builder();
      b.block(f.x - 0.12, f.y - 0.05, -0.3, f.w + 0.24, 0.08, 2.5, BLACK);
      const bars = Math.max(4, Math.round(f.w / 0.22));
      for (let i = 0; i <= bars; i++) b.block(f.x + (f.w * i) / bars - 0.035, f.y - 0.02, -0.3, 0.07, 0.08, 2.4, IRON);
      for (const z of [0.9, -1.5]) b.block(f.x - 0.12, f.y - 0.04, z, f.w + 0.24, 0.12, 0.14, BRASS);
      // embers of the heater under the bars
      for (let i = 0; i < bars; i++) b.block(f.x + (f.w * (i + 0.3)) / bars, f.y - 0.03, -0.3, (f.w / bars) * 0.4, 0.07, 1.9, { color: "#c4501c", glow: 0.7, wear: 0.4 });
      const grate = new THREE.Mesh(b.build(), world);
      const sheets = [-0.75, 0.55].map((z, i) => {
        const m = new THREE.ShaderMaterial({
          vertexShader: windVertex, fragmentShader: windFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { ...air, uOn: { value: 1 }, uTall: { value: f.h }, uSeed: { value: n * 0.37 + i * 0.51 } },
        });
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(f.w * 1.08, f.h * 1.12), m);
        sheet.position.set(x, f.y + f.h * 0.56, z);
        sheet.renderOrder = 4;
        return sheet;
      });
      this.group.add(grate, ...sheets);
      const lamp = { position: new THREE.Vector3(x, f.y + 0.5, 0.4), power: 1 };
      this.lamps.push(lamp);
      return { grate, sheets, lamp, on: 1 };
    });
  }
  draw(next: GameView, dt: number) {
    this.items.forEach((it, i) => {
      it.on = ease(it.on, next.fans[i]?.active ? 1 : 0, 7, dt);
      for (const s of it.sheets) {
        s.material.uniforms.uOn.value = it.on;
        s.visible = it.on > 0.01;
      }
      it.lamp.power = 0.25 + it.on * 0.9;
    });
  }
  dispose() {
    for (const it of this.items) {
      it.grate.geometry.dispose();
      for (const s of it.sheets) {
        s.geometry.dispose();
        s.material.dispose();
      }
    }
  }
}

/** A tray on two cables that run up out of sight. */
export class Lifts {
  readonly group = new THREE.Group();
  private readonly items;
  constructor(level: LevelData, world: THREE.Material) {
    this.items = level.lifts.map((l) => {
      const b = new Builder();
      b.block(0, l.h - 0.12, -0.3, l.w, 0.12, 2.4, IRON);
      b.block(0.08, 0, -0.3, l.w - 0.16, Math.max(0.05, l.h - 0.12), 2.1, BLACK);
      for (const z of [0.92, -1.5]) b.block(-0.03, l.h - 0.14, z, l.w + 0.06, 0.14, 0.08, BRASS);
      // hazard stripes on the lip, so it reads as something that moves
      const n = Math.max(3, Math.round(l.w / 0.3));
      for (let i = 0; i < n; i += 2) b.block((l.w * i) / n, l.h - 0.13, 0.98, l.w / n, 0.11, 0.05, { color: "#c9923a", wear: 0.8 });
      for (const x of [0.12, l.w - 0.12]) {
        b.cylinder(0.022, 22, BLACK, { x, y: l.h + 11, z: -1.3 }, 0.022, 6);
        b.add(new THREE.TorusGeometry(0.07, 0.02, 6, 14), BRASS, { x, y: l.h + 0.05, z: -1.3 });
      }
      const mesh = new THREE.Mesh(b.build(), world);
      mesh.layers.enable(CASTS);
      this.group.add(mesh);
      return mesh;
    });
  }
  draw(prev: GameView, next: GameView, alpha: number, cut: boolean) {
    this.items.forEach((m, i) => {
      const b = next.lifts[i];
      if (!b) return;
      const a = cut ? b : (prev.lifts[i] ?? b);
      m.position.set(a.x + (b.x - a.x) * alpha, a.y + (b.y - a.y) * alpha, 0);
    });
  }
  dispose() {
    for (const m of this.items) m.geometry.dispose();
  }
}
