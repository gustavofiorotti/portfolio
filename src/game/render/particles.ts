import * as THREE from "three";
import { OPENING, type AirUniforms } from "./air";
import { random } from "./random";

const moteVertex = /* glsl */ `
  ${OPENING}
  attribute vec4 aSeed;
  uniform vec3 uBox;
  uniform float uPixel;
  varying float vA;
  void main() {
    // a box of dust that travels with the camera and wraps around it
    vec3 p = aSeed.xyz * uBox;
    p += vec3(sin(uTime * 0.21 + aSeed.w * 40.0) * 0.5 + uTime * 0.09, -uTime * 0.07 + sin(uTime * 0.3 + aSeed.w * 9.0) * 0.2, 0.0);
    p.xy = mod(p.xy - cameraPosition.xy, uBox.xy) - uBox.xy * 0.5 + cameraPosition.xy;
    p.z = 3.0 - aSeed.z * uBox.z;
    float lit = gaps(p) * unshadowed(p);
    vA = (0.05 + lit) * (0.35 + 0.65 * fract(aSeed.w * 7.3)) * uLight;
    vec4 v = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * v;
    gl_PointSize = uPixel * mix(0.018, 0.045, aSeed.w) / -v.z;
  }`;
const moteFragment = /* glsl */ `
  uniform vec3 uKey;
  varying float vA;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float k = smoothstep(0.5, 0.05, length(d));
    gl_FragColor = vec4(uKey * k * vA * 0.32, 1.0);
  }`;

/** Dust in the air: it only shows where a beam crosses it. */
export function motes(air: AirUniforms, count: number) {
  const rnd = random(77);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: count * 4 }, rnd), 4));
  const m = new THREE.ShaderMaterial({
    vertexShader: moteVertex,
    fragmentShader: moteFragment,
    uniforms: { ...air, uBox: { value: new THREE.Vector3(24, 12, 11) }, uPixel: { value: 1000 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 6;
  return points;
}

const puffVertex = /* glsl */ `
  attribute vec3 aFrom, aSpeed;
  attribute vec4 aLife; // birth, duration, size, kind (0 dust, 1 spark, 2 glass)
  uniform float uTime, uPixel, uLight;
  varying float vA, vKind, vGlass;
  void main() {
    float t = uTime - aLife.x, k = clamp(t / max(aLife.y, 0.001), 0.0, 1.0);
    vKind = min(aLife.w, 1.0); vGlass = step(1.5, aLife.w);
    vec3 p = mix(aFrom + aSpeed * (1.0 - exp(-t * 3.2)) / 3.2, aFrom + aSpeed * t + vec3(0.0, -4.2 * t * t, 0.0), vKind);
    vA = t < 0.0 || k >= 1.0 ? 0.0 : mix((1.0 - k) * min(1.0, t * 14.0), 1.0 - k * k, vKind) * uLight;
    vec4 v = viewMatrix * vec4(p, 1.0);
    gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = uPixel * aLife.z * mix(0.5 + k * 1.6, 1.0 - k * 0.6, vKind) / -v.z;
  }`;
const puffFragment = /* glsl */ `
  uniform vec3 uHigh, uKey, uSpark;
  varying float vA, vKind, vGlass;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float soft = max(0.0, 1.0 - r);
    vec3 c = mix(uHigh * 0.9 + uKey * 0.12, mix(uSpark * 2.2, vec3(0.5, 0.68, 0.7), vGlass), vKind);
    float a = mix(soft * soft * 0.3, smoothstep(1.0, 0.3, r), vKind) * vA;
    gl_FragColor = vec4(pow(c, vec3(0.4545)) * a, a * (1.0 - vKind));
  }`;

const POOL = 160;

/** Short-lived particles from a fixed pool: landing dust, scuffs, sparks and the glitter of a token. */
export class Puffs {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private next = 0;
  private readonly rnd = random(9);
  private readonly from = new THREE.BufferAttribute(new Float32Array(POOL * 3), 3);
  private readonly speed = new THREE.BufferAttribute(new Float32Array(POOL * 3), 3);
  private readonly life = new THREE.BufferAttribute(new Float32Array(POOL * 4).fill(-99), 4);

  constructor(air: AirUniforms) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(POOL * 3), 3));
    g.setAttribute("aFrom", this.from).setAttribute("aSpeed", this.speed).setAttribute("aLife", this.life);
    const m = new THREE.ShaderMaterial({
      vertexShader: puffVertex,
      fragmentShader: puffFragment,
      uniforms: { ...air, uPixel: { value: 1000 }, uSpark: { value: new THREE.Color("#ffb35c") } },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
  }

  private emit(now: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, kind: 0 | 1 | 2) {
    const i = this.next;
    this.next = (this.next + 1) % POOL;
    this.from.setXYZ(i, x, y, z).needsUpdate = true;
    this.speed.setXYZ(i, vx, vy, vz).needsUpdate = true;
    this.life.setXYZW(i, now, life, size, kind).needsUpdate = true;
  }

  /** Dust pushed out sideways from the feet; `force` 0..1. */
  dust(now: number, x: number, y: number, force: number) {
    const n = Math.round(2 + force * 13);
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2;
      const v = (0.5 + this.rnd() * 1.6) * (0.35 + force);
      this.emit(now, x + Math.cos(a) * 0.25, y + 0.05, Math.sin(a) * 0.25, Math.cos(a) * v, 0.15 + this.rnd() * 0.5 * force, Math.sin(a) * v * 0.6, 0.5 + this.rnd() * 0.6, 0.16 + force * 0.2, 0);
    }
  }

  private smoking = 0;
  /** Smoke going up; `n`: how many puffs of it, in parts of one if need be. */
  smoke(now: number, x: number, y: number, n: number) {
    for (this.smoking += n; this.smoking >= 1; this.smoking--) {
      this.emit(now, x + (this.rnd() - 0.5) * 0.6, y, this.rnd() * 0.5, (this.rnd() - 0.5) * 0.5, 1.6 + this.rnd() * 1.6, 0, 1.1 + this.rnd() * 0.9, 0.5 + this.rnd() * 0.4, 0);
    }
  }

  /** Splinters of glass, thrown up and out. */
  glints(now: number, x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const s = 1 + this.rnd() * 2.4;
      const a = Math.PI * (0.1 + this.rnd() * 0.8);
      this.emit(now, x + (this.rnd() - 0.5) * (n > 5 ? 1.3 : 0.1), y, (this.rnd() - 0.5) * 1.2, Math.cos(a) * s, Math.sin(a) * s, (this.rnd() - 0.5) * s, 0.35 + this.rnd() * 0.5, 0.025 + this.rnd() * 0.035, 2);
    }
  }

  sparks(now: number, x: number, y: number, n: number, v: number) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI;
      const s = v * (0.35 + this.rnd());
      this.emit(now, x, y, 0, Math.cos(a) * s, Math.sin(a) * s, (this.rnd() - 0.5) * s, 0.25 + this.rnd() * 0.5, 0.035 + this.rnd() * 0.035, 1);
    }
  }

  /** What falls from a bite, down and towards us. */
  crumbs(now: number, x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) this.emit(now, x, y, z, (this.rnd() - 0.5) * 1.8, 0.3 + this.rnd() * 1.1, this.rnd() * 0.5, 0.45 + this.rnd() * 0.35, 0.045 + this.rnd() * 0.04, 1);
  }

  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
