import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

const vertex = /* glsl */ `
  varying vec3 vP;
  void main() {
    vP = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    gl_Position.z -= 0.0006 * gl_Position.w;
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  varying vec3 vP;
  void main() {
    vec2 screen = gl_FragCoord.xy / uView;
    float d = (screen.x - uDark.x) * uDark.y * uDarkWay;
    float gone = smoothstep(1.2, -1.5, d) * uDark.z;
    // nor on the other side of the steel that keeps it out (air.ts)
    if (uDarkWall.w > 0.0 && screen.y > uDarkWall.y) gone *= step((screen.x - uDarkWall.x) * uDarkWay, 0.0);
    if (gone < 0.01) discard;
    // uneven, like chalk half rubbed off, and fainter the further back it stood
    float chalk = 0.45 + 0.55 * smoothstep(0.3, 0.7, texture2D(uNoise, vP.xy * 0.35 + vP.z).r);
    gl_FragColor = vec4(vec3(0.62, 0.68, 0.72), gone * chalk * 0.55 * exp(-max(0.0, -2.0 - vP.z) * 0.09));
  }`;

/** What the dark leaves of the things it clears away: a pale line round where each one stood. */
export function outlineMaterial(air: AirUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: air, transparent: true, depthWrite: false });
}

export function outlinesOf(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.LineSegments {
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 40), material);
  lines.renderOrder = 3;
  lines.matrixAutoUpdate = false;
  return lines;
}
