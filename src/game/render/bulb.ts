import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

const vertex = /* glsl */ `
  varying vec3 vN, vV;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// lit from inside: hot in the middle, its own colour towards the edge, where glass is thickest
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform vec3 uTint, uHeart;
  varying vec3 vN, vV;
  void main() {
    float k = max(dot(normalize(vN), normalize(vV)), 0.0);
    gl_FragColor = finish(mix(uTint, uHeart, smoothstep(0.55, 1.0, k)), 1.0);
  }`;

const PROFILE = [[0.13, 0], [0.15, 0.1], [0.23, 0.26], [0.33, 0.44], [0.37, 0.62], [0.34, 0.8], [0.24, 0.94], [0.12, 1.01], [0, 1.03]];

/** The light bulb Bobby carries on the page (components/mascot/LightBulb.tsx), lit. Its foot is at the origin. */
export function litBulb(air: AirUniforms): THREE.Group {
  const paint = (tint: string, heart: string, gain: number) =>
    new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...air, uTint: { value: new THREE.Color(tint).multiplyScalar(gain) }, uHeart: { value: new THREE.Color(heart).multiplyScalar(gain) } } });
  const g = new THREE.Group();
  const cap = paint("#23201d", "#5b554c", 1);
  const outline = new THREE.CatmullRomCurve3(PROFILE.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(22).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(outline, 24), paint("#f0962c", "#ffe9b4", 1.7)));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.26, 16).translate(0, -0.12, 0), cap));
  for (const y of [-0.06, -0.14]) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.147, 0.018, 6, 18).rotateX(Math.PI / 2).translate(0, y, 0), cap));
  return g;
}
