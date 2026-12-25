import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";
import type { Watcher } from "./scenery/relics";

const vertex = /* glsl */ `
  attribute vec3 aMid;
  attribute vec3 aOwn; // size, side, seed
  uniform vec4 uDawn;
  uniform float uTime, uLight;
  varying vec2 vUv;
  varying float vOpen;
  varying vec3 vP;
  void main() {
    float dx = uDawn.w - aMid.x, near = abs(dx);
    // asleep until he comes by; they look, and pretend to sleep again once he has gone
    float woken = smoothstep(7.5 + aOwn.z * 2.0, 5.5 + aOwn.z, near) * smoothstep(0.6, 0.9, uLight);
    float beat = fract(uTime * 0.21 + aOwn.z * 7.0);
    float blink = 1.0 - smoothstep(0.022, 0.0, abs(beat - 0.5));
    vOpen = woken * mix(blink, 1.0, step(0.022, abs(beat - 0.5)));
    vUv = position.xy;
    vec3 p = aMid;
    p.x += (aOwn.y * 0.36 + clamp(dx * 0.05, -0.3, 0.3)) * aOwn.x + position.x * aOwn.x * 0.34;
    p.y += (0.06 - smoothstep(6.0, 0.0, near) * 0.12) * aOwn.x + position.y * aOwn.x * 0.34;
    vP = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  varying vec2 vUv;
  varying float vOpen;
  varying vec3 vP;
  void main() {
    if (vOpen < 0.04) discard;
    vec2 r = vec2(0.62, 0.9 * max(vOpen, 0.09));
    float d = (length(vUv / r) - 1.0) * r.y;
    float a = 1.0 - smoothstep(-0.06, 0.06, d);
    if (a < 0.01) discard;
    // no light of the place on them, so they are all that is left when the dark goes by
    float haze = exp(-max(0.0, -1.2 - vP.z) * uDensity);
    gl_FragColor = vec4(vec3(0.86, 0.84, 0.78) * mix(0.5, 0.85, haze), a * 0.9);
  }`;

/** The eyes of the retired logos (scenery/relics.ts), all of them in one draw. */
export function watcherEyes(watchers: Watcher[], air: AirUniforms): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const position: number[] = [], mid: number[] = [], own: number[] = [], index: number[] = [];
  watchers.forEach((w, i) => {
    for (const side of [-1, 1]) {
      const base = position.length / 3;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        position.push(x, y, 0);
        mid.push(w.x, w.y, w.z + 0.03);
        own.push(w.r, side, (i * 0.618) % 1);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aMid", new THREE.Float32BufferAttribute(mid, 3));
  g.setAttribute("aOwn", new THREE.Float32BufferAttribute(own, 3));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: air, transparent: true, depthWrite: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = watchers.length > 0;
  return mesh;
}
