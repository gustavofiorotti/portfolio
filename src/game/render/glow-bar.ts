import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

const vertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uTint;
  uniform float uGain, uHalf, uSpread;
  varying vec2 vAt;
  void main() {
    float d = length(vec2(max(0.0, abs(vAt.x) - uHalf), vAt.y)) / uSpread;
    float k = max(0.0, 1.0 - d);
    vec3 c = uTint * uGain * k * k * k * 0.5;
    gl_FragColor = vec4(c * spared(gl_FragCoord.xy / uView) * dawn(gl_FragCoord.xy / uView), 1.0);
  }`;

export type GlowBar = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

const PLANE = new THREE.PlaneGeometry(1, 1);

/** The light round a tube `length` long lying along its x: as far as `spread` from it. */
export function glowBar(air: AirUniforms, color: string, length: number, spread: number): GlowBar {
  const m = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...air, uTint: { value: new THREE.Color(color) }, uGain: { value: 1 }, uHalf: { value: 0 }, uSpread: { value: spread } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(PLANE.clone(), m);
  mesh.renderOrder = 3;
  stretch(mesh, length);
  return mesh;
}

export function stretch(bar: GlowBar, length: number) {
  const spread = bar.material.uniforms.uSpread.value as number;
  bar.material.uniforms.uHalf.value = length / 2;
  bar.scale.set(length + spread * 2, spread * 2, 1);
}
