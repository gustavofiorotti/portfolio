import * as THREE from "three";
import type { LevelData } from "../core/types";
import { AIR, type AirUniforms } from "./air";
import { Builder } from "./builder";

/** How long the light stays on the switch before it takes us back to them, in seconds. */
const HOLD = 1.6;
const BLINK = 0.75;

/** `seconds` since the light got to the switch: how lit it is, how white the picture, and which side of the cut we are on. */
export function homecoming(seconds: number): { lit: number; white: number; home: boolean } {
  if (seconds < 0) return { lit: 0, white: 0, home: false };
  const out = THREE.MathUtils.smoothstep(seconds, HOLD, HOLD + BLINK);
  const back = 1 - THREE.MathUtils.smoothstep(seconds, HOLD + BLINK + 0.1, HOLD + BLINK + 1.3);
  return { lit: THREE.MathUtils.smoothstep(seconds, 0.08, 0.4), white: Math.min(out, back), home: seconds > HOLD + BLINK };
}

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vP = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uLit;
  varying vec2 vUv;
  varying vec3 vP;
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    // daylight of the page getting in all round the plate, and through the slot of the key
    vec2 p = (vUv - 0.5) * vec2(9.0, 9.0);
    float d = box(p, vec2(1.02, 1.52), 0.24);
    float halo = d > 0.0 ? exp(-d * 1.15) : 1.0;
    float slit = 1.0 - smoothstep(0.0, 0.1, abs(d));
    float a = (halo * 0.62 + slit * 0.9) * uLit * smoothstep(4.5, 3.0, length(p));
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.98, 0.94), slit), min(1.0, a));
  }`;

/** The page's switch from behind: where the cable starts and, at the very end, where the light gets to. */
export class PageSwitch {
  readonly group = new THREE.Group();
  readonly at: THREE.Vector3;
  private readonly key: THREE.Mesh;
  private readonly glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly lit = { value: 0 };

  constructor(level: LevelData, world: THREE.Material, air: AirUniforms) {
    this.at = new THREE.Vector3(level.start.x - 0.6, level.start.y + 9.4, -3);
    const b = new Builder();
    const metal = { color: "#8d8f8a", shine: 0.6, wear: 0.7 }, dark = { color: "#16181a", wear: 0.5 }, brass = { color: "#b08a4e", shine: 0.7, wear: 0.5 };
    b.slab(2, 3, 0.14, 0.24, { color: "#d9d5ca", shine: 0.4, wear: 0.4 }, { x: 0, y: 0, z: 0 });
    // the frame that holds it to the wall, open where the key goes through
    for (const x of [-0.62, 0.62]) b.slab(0.24, 2.3, 0.16, 0.05, metal, { x, y: 0, z: 0.14 });
    for (const y of [-1.05, 1.05]) b.slab(1.48, 0.24, 0.16, 0.05, metal, { x: 0, y, z: 0.15 });
    for (const x of [-0.62, 0.62]) for (const y of [-0.95, 0.95]) {
      b.cylinder(0.1, 0.12, brass, { x, y, z: 0.27, rx: Math.PI / 2 }, 0.1, 14);
      b.slab(0.15, 0.03, 0.03, 0.01, dark, { x, y, z: 0.34, rz: x * 1.2 });
    }
    // the wires that go into it, one of them from the cable
    b.cable([0.62, -0.95, 0.3], [0, -2, 0], 0.1, 0.045, { color: "#8a3a2c" }, 10).cable([-0.62, -0.95, 0.3], [0, -2, 0], 0.1, 0.045, { color: "#35506b" }, 10);
    b.cylinder(0.12, 0.3, dark, { x: 0, y: -2, z: 0 });
    const k = new Builder();
    k.slab(0.86, 1.72, 0.3, 0.1, metal, { x: 0, y: 0, z: 0 }).slab(0.5, 0.16, 0.12, 0.04, dark, { x: 0, y: 0, z: 0.2 });
    this.key = new THREE.Mesh(k.build(), world);
    this.key.position.z = 0.12;
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...air, uLit: this.lit }, transparent: true, depthWrite: false }));
    this.glow.position.z = -0.12;
    this.glow.renderOrder = 1;
    this.group.add(new THREE.Mesh(b.build(), world), this.key, this.glow);
    this.group.position.copy(this.at);
  }

  draw(lit: number) {
    this.lit.value = lit;
    this.glow.visible = lit > 0;
    // the key goes over to the other side as the light comes on
    this.key.rotation.x = 0.16 - 0.32 * lit;
  }

  dispose() {
    this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.glow.material.dispose();
  }
}
