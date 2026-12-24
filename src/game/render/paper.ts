import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

const vertex = /* glsl */ `
  uniform float uBend, uTime;
  varying vec2 vUv;
  varying vec3 vP, vN;
  void main() {
    vUv = uv;
    // a sheet only ever bends one way at a time: along its length, with a small wave that runs through it
    float s = position.x * 1.15 + position.y * 0.35;
    float lift = uBend * s * s * 1.5 + sin(s * 5.0 - uTime * 9.0) * 0.035 * min(1.0, abs(uBend) * 3.0);
    float slope = uBend * s * 3.0;
    vec4 w = modelMatrix * vec4(position.xy, lift, 1.0);
    vP = w.xyz;
    vN = normalize(mat3(modelMatrix) * normalize(vec3(-slope * 1.15, -slope * 0.35, 1.0)));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uLids;
  varying vec2 vUv;
  varying vec3 vP, vN;
  float eye(vec2 p, float side) {
    vec2 q = (p - vec2(side * 0.1, 0.035)) / vec2(0.055, 0.085 * max(uLids, 0.08));
    return 1.0 - smoothstep(0.88, 1.06, length(q));
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.0, 1.25);
    float a = atan(p.y, p.x), r = length(p);
    // he is printed on it, fur and all, a little squashed; from behind the ink shows through
    float hairs = texture2D(uNoise, vec2(a * 1.9, r * 0.35)).r - 0.5;
    float ink = 1.0 - smoothstep(0.355, 0.385, r + hairs * 0.085);
    float tone = 0.82 + texture2D(uNoise, p * 1.7).r * 0.36;
    vec3 paper = vec3(0.80, 0.765, 0.69) * (0.93 + 0.14 * texture2D(uNoise, p * 0.9 + 0.3).g);
    // folded once each way
    paper *= 1.0 - 0.16 * exp(-abs(p.x + 0.012) * 90.0) - 0.13 * exp(-abs(p.y - 0.02) * 90.0);
    vec3 red = mix(vec3(0.23, 0.012, 0.009), vec3(0.55, 0.022, 0.015), smoothstep(0.42, 0.1, length(p - vec2(-0.05, 0.08)))) * tone;
    vec3 col = mix(paper, red, ink * (gl_FrontFacing ? 0.96 : 0.24));
    if (gl_FrontFacing) col = mix(col, vec3(0.93), max(eye(p, -1.0), eye(p, 1.0)));
    vec3 n = gl_FrontFacing ? vN : -vN;
    vec3 l = vec3(0.34) + mix(uLow * 0.5, uHigh * 1.15, n.y * 0.5 + 0.5) + uKey * max(dot(n, uDir), 0.0) * 0.5 + lamps(vP, n);
    gl_FragColor = finish(col * l, 1.0);
  }`;

export type Sheet = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; lids: number };

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Meters in front of the way where the floor ends, and so where he can go down past it. */
const EDGE = 2.75;
/** One swing to a side, in seconds. */
const SWING = 0.62;

/**
 * What is left of him, `u` seconds after whatever flattened him let go: a sheet of paper that peels
 * off the floor, is taken up by a breath of air towards us, and goes down swinging past the edge of
 * the floor, under everything. Measured from the floor where he was; `out`: how far towards us it
 * has to slide first, when something still lies on him.
 */
export function sheetAt(u: number, facing: number, out = 0): Sheet {
  const slides = smooth(0, 0.3, u);
  const t = Math.max(0, u - 0.28);
  const peel = smooth(0, 0.34, t);
  const over = smooth(0.1, 0.95, t);
  const falls = Math.max(0, t - 0.62);
  const swing = Math.sin((t / SWING) * Math.PI) * smooth(0.25, 0.8, t);
  const turn = Math.cos((t / SWING) * Math.PI) * smooth(0.25, 0.8, t);
  const z = out * slides + (EDGE - out) * over;
  return {
    x: facing * swing * 0.75,
    // each swing ends a little higher than its middle, as leaves do
    y: 0.04 + Math.sin(smooth(0, 0.62, t) * Math.PI * 0.5) * 0.95 - falls * 1.35 - falls * falls * 0.75 + Math.abs(swing) * 0.22 * smooth(0.6, 1, t),
    z,
    rx: -Math.PI / 2 + peel * 1.32 - swing * 0.18 + 0.2 * smooth(1, 1.6, t) * turn,
    ry: facing * turn * 0.42 * peel,
    rz: -facing * swing * 0.52,
    bend: 0.05 + 0.75 * Math.sin(Math.min(1, t / 0.34) * Math.PI) * (t < 0.34 ? 1 : 0) + turn * 0.34 * smooth(0.3, 0.6, t),
    lids: Math.abs(t - 0.62) < 0.06 || Math.abs(t - 1.28) < 0.06 ? 0 : 1,
  };
}

export class Paper {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  constructor(air: AirUniforms) {
    const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide, uniforms: { ...air, uBend: { value: 0 }, uLids: { value: 1 } } });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.4, 14, 14), m);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  draw(s: Sheet | null, x: number, y: number) {
    this.mesh.visible = s !== null;
    if (!s) return;
    this.mesh.position.set(x + s.x, y + s.y, s.z);
    this.mesh.rotation.set(s.rx, s.ry, s.rz, "ZYX");
    this.mesh.material.uniforms.uBend.value = s.bend;
    this.mesh.material.uniforms.uLids.value = s.lids;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
