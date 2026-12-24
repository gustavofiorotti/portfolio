import * as THREE from "three";
import { coatGeometry } from "@/components/mascot/gufi-coat";
import { AIR, OPENING, type AirUniforms } from "./air";
import type { Face } from "./face";
import { CASTS } from "./shadow";

/**
 * Gufi and Bobby as on the site: a ball of real strands (gufi-coat.ts) with felt oval eyes. Only
 * the light is this world's: it comes from above and behind, so the fur's rim glows and the face
 * stays readable in the haze.
 */
const RADIUS = 0.92;
const LENGTH = 0.2;
/** Drawn height of the ball, fur included, in its own units. */
const DRAWN = 2.12;

const furVertex = /* glsl */ `
  ${OPENING}
  attribute float aT, aSide;
  attribute vec3 aDir, aB1;
  attribute vec4 aRnd;
  uniform float uRadius, uLength, uWidth, uFaceTrim;
  uniform vec3 uTrail, uHeart;
  varying float vT, vShade, vSide, vOpen;
  varying vec3 vTan, vNor, vView, vDir, vP;
  void main() {
    float t = aT, tt = t * t;
    float len = uLength * aRnd.x * mix(1.0, uFaceTrim, smoothstep(0.3, 0.75, aDir.z));
    vec3 b2 = cross(aDir, aB1);
    float c = aRnd.y * 6.2831 + t * 2.5, cc = cos(c), sc = sin(c);
    vec3 idle = vec3(sin(uTime * 1.4 + aDir.y * 6.0), 0.0, cos(uTime * 1.1 + aDir.x * 6.0)) * 0.06;
    vec3 bow = vec3(0.0, -0.45, 0.0) + idle + uTrail + (aB1 * cc + b2 * sc) * 0.3;
    vec3 p = aDir * (uRadius + len * t) + bow * tt * len;
    vec3 d = (aDir + bow * 2.0 * t + (b2 * cc - aB1 * sc) * 0.75 * tt) * len;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vec3 T = normalize(mat3(modelMatrix) * d), V = normalize(cameraPosition - w.xyz);
    w.xyz += normalize(cross(T, V)) * aSide * uWidth * length(modelMatrix[0].xyz) * aRnd.z * (1.0 - t * 0.92);
    vT = t; vShade = aRnd.w; vSide = aSide;
    vTan = T; vView = V; vDir = aDir; vNor = normalize(mat3(modelMatrix) * aDir); vP = w.xyz;
    // the light he stands in, asked once above him: his own shadow must not fall on him
    vOpen = gaps(uHeart) * unshadowed(uHeart + uDir * 1.3);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const LIT = /* glsl */ `
  const float NIGHT = 0.42; // with the lights out he keeps a little light of his own
  uniform vec3 uColor, uRim;
  uniform float uTwoTone, uFill, uLogo, uCarry;
  varying vec3 vNor, vView, vDir, vP;
  varying float vOpen;
  vec3 coat() { return uTwoTone > 0.5 ? mix(uRim, uColor, smoothstep(0.42, 0.66, vDir.z)) : uColor; }
  // the light the logo was drawn in, so the opening can swap one for the other unseen
  vec4 posed(vec4 game, vec3 n, float ao) {
    if (uLogo <= 0.0) return game;
    float side = mix(0.66, 1.12, smoothstep(-0.7, 0.8, dot(n, normalize(vec3(-0.45, 0.85, 0.6)))));
    return vec4(mix(game.rgb, pow(coat() * side * ao, vec3(0.4545)), uLogo), game.a);
  }
  // soft front fill (never black), the haze from above, lamps, and the key grazing from behind
  vec3 light(vec3 n) {
    float up = n.y * 0.5 + 0.5;
    float front = clamp(dot(n, normalize(vec3(-0.35, 0.55, 0.75))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 l = vec3(uFill) * (0.3 + 0.7 * front * front) + mix(uLow * 0.5, uHigh * 1.05, up);
    float k = clamp(dot(n, uDir) * 0.62 + 0.38, 0.0, 1.0);
    return l + uKey * k * k * (0.2 + 0.8 * vOpen) * 0.62 + lamps(vP, n);
  }`;

const furFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  ${LIT}
  varying float vT, vShade, vSide;
  varying vec3 vTan;
  void main() {
    vec3 T = normalize(vTan), G = normalize(vNor), S = normalize(cross(T, vView));
    vec3 R = cross(S, T) * sqrt(max(0.0, 1.0 - vSide * vSide * 0.8)) + S * vSide * 0.9;
    vec3 n = normalize(G * 1.3 + R * 0.45);
    float ao = mix(0.66, 1.0, smoothstep(0.0, 0.8, vT));
    vec3 col = coat() * mix(0.9, 1.1, vShade) * light(n) * ao;
    // thin fur in front of a light: the edge of the coat catches it
    float rim = pow(max(0.0, 1.0 - abs(dot(G, normalize(vView)))), 1.7) * (0.35 + 0.65 * vT);
    float behind = clamp(dot(G, uDir) * 0.7 + 0.4, 0.0, 1.0);
    col += (coat() * 1.1 + vec3(0.035, 0.028, 0.026)) * uKey * rim * behind * (0.5 + 0.5 * vOpen) * 1.7;
    gl_FragColor = posed(finishAt(col, 1.0, max(uLight, uCarry * NIGHT)), n, ao * mix(0.9, 1.1, vShade));
  }`;

const skinVertex = /* glsl */ `
  ${OPENING}
  uniform vec3 uHeart;
  varying vec3 vNor, vView, vDir, vP;
  varying float vOpen;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz; vDir = normalize(position);
    vNor = normalize(mat3(modelMatrix) * normal); vView = normalize(cameraPosition - w.xyz);
    vOpen = gaps(uHeart);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const skinFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  ${LIT}
  void main() { gl_FragColor = posed(finishAt(coat() * light(normalize(vNor)) * 0.7, 1.0, max(uLight, uCarry * NIGHT)), normalize(vNor), 0.75); }`;

const eyeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * seen;
    // over the short fur of the face: a hand's breadth nearer in meters, so from any distance what is in front of him hides them too
    vec4 nearer = projectionMatrix * vec4(seen.xyz * (1.0 - 0.13 / length(seen.xyz)), 1.0);
    gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }`;
const eyeFragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uInk;
  uniform float uOpen, uWide, uLidA, uLidO, uHappy, uSide, uSelf, uLogo;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 0.6;
    vec2 r = vec2(0.13 * uWide, 0.188 * max(uOpen, 0.07));
    float d = (length(p / r) - 1.0) * min(r.x, r.y);
    float a = uLidA * uSide;
    d = max(d, dot(p - vec2(0.0, uLidO), vec2(-sin(a), cos(a))));
    d = max(d, -(length(p - vec2(0.0, -0.19)) - 0.19 * uHappy));
    float aa = fwidth(d) + 0.0008, ink = 1.0 - smoothstep(-aa, aa, d);
    float alpha = max(ink, (1.0 - smoothstep(0.0, 0.035, d)) * 0.3);
    if (alpha < 0.01) discard;
    vec4 c = finish(uInk * (uSelf + (uHigh.g + 0.25) * 0.9) * ink, alpha);
    // his eyes are the last thing the dark takes
    gl_FragColor = vec4(mix(max(c.rgb, uInk * uSelf * 0.82 * ink), uInk * ink, uLogo), alpha);
  }`;

/** The colour of the current. */
const ICE = new THREE.Color("#bcd9ff");
/** Burnt: black, and still glowing at the tips. */
const SOOT = new THREE.Color("#0f0b0a");
const GREY = new THREE.Color();
const CINDER = new THREE.Color("#3a1a10");

export type Look = {
  color: string;
  rim?: string;
  eyes: string;
  /** How much the eyes shine on their own. */
  eyeGlow: number;
  strands: number;
  /** Drawn height in meters. */
  height: number;
  seed: number;
  fill: number;
  /** For phones: the same hairs, each bent in this many places instead of the site's five. */
  bends?: number;
};

/** The coat with `bends` pieces a hair instead of the site's five: he is small on a phone. */
function bent(coat: THREE.InstancedBufferGeometry, bends: number): THREE.InstancedBufferGeometry {
  const t: number[] = [], side: number[] = [], index: number[] = [];
  for (let i = 0; i <= bends; i++) {
    t.push(i / bends, i / bends);
    side.push(-1, 1);
    const k = i * 2;
    if (i < bends) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  coat.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(t.length * 3), 3));
  coat.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1));
  coat.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  coat.setIndex(index);
  return coat;
}

export class Character {
  /** Placed at the feet. */
  readonly group = new THREE.Group();
  readonly body = new THREE.Group();
  /** Turns the eyes across the face. */
  readonly gaze = new THREE.Group();
  readonly scale: number;
  private readonly own;
  private readonly eyes: THREE.ShaderMaterial[] = [];
  private readonly caster: THREE.Mesh;
  private readonly junk: { dispose(): void }[] = [];
  private readonly heart = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  private readonly bends?: number;
  private readonly coat: THREE.Color;
  private readonly rim: THREE.Color;

  constructor(private readonly air: AirUniforms, look: Look) {
    this.bends = look.bends;
    this.coat = new THREE.Color(look.color);
    this.rim = new THREE.Color(look.rim ?? look.color);
    this.scale = look.height / DRAWN;
    this.own = {
      uRadius: { value: RADIUS },
      uLength: { value: LENGTH },
      uWidth: { value: 0.044 * Math.sqrt(3000 / look.strands) },
      uFaceTrim: { value: 0.3 },
      uTrail: { value: new THREE.Vector3() },
      uHeart: { value: this.heart },
      uColor: { value: new THREE.Color(look.color) },
      uRim: { value: new THREE.Color(look.rim ?? look.color) },
      uTwoTone: { value: look.rim ? 1 : 0 },
      uFill: { value: look.fill },
      uLogo: { value: 0 },
      uCarry: { value: look.rim ? 1 : 0 },
    };
    this.ball(this.body, RADIUS, look.strands, look.seed, this.own);

    this.caster = new THREE.Mesh(this.keep(new THREE.SphereGeometry(RADIUS + 0.06, 20, 14)));
    this.caster.layers.set(CASTS);
    this.body.add(this.caster);

    const plane = this.keep(new THREE.PlaneGeometry(0.6, 0.6));
    for (const side of [-1, 1]) {
      const m = this.keep(
        new THREE.ShaderMaterial({
          vertexShader: eyeVertex,
          fragmentShader: eyeFragment,
          transparent: true,
          depthWrite: false,
          uniforms: {
            ...air,
            uInk: { value: new THREE.Color(look.eyes) },
            uSelf: { value: look.eyeGlow },
            uOpen: { value: 1 },
            uWide: { value: 1 },
            uLidA: { value: 0 },
            uLidO: { value: 0.3 },
            uHappy: { value: 0 },
            uSide: { value: side },
            uLogo: this.own.uLogo,
          },
        }),
      );
      const eye = new THREE.Mesh(plane, m);
      eye.position.set(side * 0.215, 0.08, 0.975);
      eye.rotation.y = side * 0.13;
      eye.renderOrder = 2;
      this.eyes.push(m);
      this.gaze.add(eye);
    }
    this.body.add(this.gaze);
    this.group.add(this.body);
  }

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.junk.push(thing);
    return thing;
  }

  /** A furry ball inside `parent`: the body, or one of Bobby's hands. */
  private ball(parent: THREE.Object3D, radius: number, strands: number, seed: number, uniforms: Record<string, THREE.IUniform>) {
    const all = { ...this.air, ...uniforms };
    const skin = this.keep(new THREE.ShaderMaterial({ vertexShader: skinVertex, fragmentShader: skinFragment, uniforms: all }));
    const fur = this.keep(new THREE.ShaderMaterial({ vertexShader: furVertex, fragmentShader: furFragment, uniforms: all, side: THREE.DoubleSide, forceSinglePass: true }));
    parent.add(new THREE.Mesh(this.keep(new THREE.SphereGeometry(radius * 1.005, 28, 20)), skin));
    const hairs = coatGeometry(strands, seed, -1.1);
    const coat = new THREE.Mesh(this.keep(this.bends ? bent(hairs, this.bends) : hairs), fur);
    coat.frustumCulled = false;
    parent.add(coat);
  }

  hand(strands: number, seed: number): THREE.Group {
    const g = new THREE.Group();
    this.ball(g, 0.17, strands, seed, { ...this.own, uRadius: { value: 0.17 }, uLength: { value: 0.09 }, uWidth: { value: 0.013 }, uFaceTrim: { value: 1 } });
    this.body.add(g);
    return g;
  }

  /** `trailX/Y`: where the fur is dragged, in world directions. `tall`: vertical squash. */
  pose(x: number, y: number, lift: number, tall: number, yaw: number, lean: number, trailX: number, trailY: number) {
    const wide = 1 / Math.sqrt(tall);
    const s = this.scale;
    this.group.position.set(x, y + lift, 0);
    // leans and squashes from the feet, turns on himself
    this.group.rotation.set(0, 0, -lean);
    this.group.scale.set(s * wide, s * tall, s * wide);
    this.body.position.y = DRAWN / 2 - 0.02;
    this.body.rotation.set(0, yaw, 0);
    this.own.uLogo.value = 0;
    this.heart.set(x, y + lift + (DRAWN / 2) * s * tall, 0);
    this.turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -yaw);
    this.own.uTrail.value.set(trailX, trailY, 0).applyQuaternion(this.turn);
  }

  /**
   * The opening: hangs in front of everything, centered at `at`, `size` meters tall and turned by
   * `yaw` and `pitch`. `logo` 1 = lit like the drawing in the header.
   */
  hang(at: THREE.Vector3, size: number, tall: number, yaw: number, pitch: number, lean: number, trail: { x: number; y: number }, logo: number) {
    this.pose(at.x, 0, 0, tall, yaw, lean, trail.x, trail.y);
    this.group.scale.multiplyScalar(size);
    const half = this.body.position.y * this.group.scale.y;
    // turned about his own middle, not about his feet
    this.group.position.set(at.x - Math.sin(lean) * half, at.y - Math.cos(lean) * half, at.z);
    this.body.rotation.x = pitch;
    this.heart.copy(at);
    this.own.uLogo.value = logo;
  }

  /** Pressed thin, after `pose`: how big he is each way, and turned to us the more he is a sheet. */
  flatten(size: { w: number; h: number; d: number }) {
    this.group.scale.set(this.scale * size.w, this.scale * size.h, this.scale * size.d);
    this.body.rotation.y *= Math.min(1, size.d);
    this.heart.y = this.group.position.y + (DRAWN / 2) * this.scale * size.h;
  }

  /** Hung in the air by his middle, after `flatten`, and turned every way: leaned to a side, over himself, and round. */
  hover(x: number, y: number, z: number, lean: number, pitch: number, turn: number) {
    this.heart.set(x, y, z);
    this.group.rotation.set(pitch, turn, -lean);
    this.group.position.set(0, -(DRAWN / 2) * this.group.scale.y, 0).applyEuler(this.group.rotation).add(this.heart);
  }

  /** Fur on end, the current running through it, and how much of it has burnt, 0..1. */
  bristle(k: number, charge: number, burn = 0) {
    this.own.uLength.value = LENGTH * (1 + k * 0.9);
    this.own.uColor.value.copy(this.coat).lerp(SOOT, burn * 0.86).lerp(ICE, charge * 0.6);
    this.own.uRim.value.copy(this.rim).lerp(CINDER, burn * 0.92).lerp(ICE, charge * 0.8);
  }

  /** Takes his colour, 0..1, after `bristle`: what is left is the grey it had. */
  drain(k: number) {
    if (k <= 0) return;
    for (const { value: c } of [this.own.uColor, this.own.uRim]) c.lerp(GREY.setScalar((c.r * 0.3 + c.g * 0.6 + c.b * 0.1) * 1.3), k);
  }

  get center(): THREE.Vector3 {
    return this.heart;
  }

  face(f: Face, open: number) {
    for (const m of this.eyes) {
      const u = m.uniforms;
      u.uOpen.value = f.happy > 0.5 ? f.open : f.open * open;
      u.uWide.value = f.width;
      u.uLidA.value = f.lidA;
      u.uLidO.value = f.lidO;
      u.uHappy.value = f.happy;
    }
  }

  dispose() {
    for (const j of this.junk) j.dispose();
  }
}
