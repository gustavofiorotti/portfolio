import * as THREE from "three";
import { AIR, type AirUniforms } from "./air";

const vertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
const fragment = /* glsl */ `
  #define STEPS 1
  ${AIR}
  uniform float uDrawn, uRubbed, uLids, uWay, uLook;
  varying vec2 vAt;
  float hash(float n) { return fract(sin(n * 91.17) * 43758.5453); }
  // drawn again and again, never twice the same: that is what makes a drawing move
  float take;
  float stroke(float d, float w) { return 1.0 - smoothstep(w * 0.45, w, abs(d)); }
  void main() {
    take = floor(uTime * 8.0);
    // rubbed off, he goes with the dust, back to where the dark came from
    vec2 p = vAt + vec2(uWay * uRubbed * uRubbed * 0.7 * texture2D(uNoise, vAt * 0.6).g, 0.0);
    float a = atan(p.y, p.x), r = length(p);
    float wob = (texture2D(uNoise, vec2(a * 0.16 + hash(take) * 3.0, 0.3)).r - 0.5) * 0.075;
    float line = stroke(r - 0.45 - wob, 0.02);
    line = max(line, 0.6 * stroke(r - 0.462 + wob * 0.8 - (texture2D(uNoise, vec2(a * 0.2, hash(take + 7.0))).g - 0.5) * 0.05, 0.013));
    // his fur: short strokes that lean over, round the rim and a few inside
    float cells = 34.0, c = (a / 6.2831853 + 0.5) * cells, id = floor(c);
    float lean = (fract(c) - 0.5 - (hash(id + take * 3.0) - 0.5) * 0.5) - (r - 0.47) * 2.6;
    float tuft = stroke(lean * 6.2831853 * r / cells, 0.016) * step(0.43, r) * step(r, 0.52 + hash(id * 3.1) * 0.05);
    float inner = stroke((fract(c * 0.5) - 0.5 - (r - 0.3) * 1.8) * 6.2831853 * r / cells * 2.0, 0.013) * step(0.3 + hash(id) * 0.05, r) * step(r, 0.37) * step(0.62, hash(floor(c * 0.5) + 4.0));
    // and his eyes, still his
    float eyes = 0.0;
    for (int i = 0; i < 2; i++) {
      vec2 q = p - vec2((float(i) * 2.0 - 1.0) * 0.1 + uLook * 0.09, 0.05);
      eyes = max(eyes, 1.0 - smoothstep(0.85, 1.1, length(q / vec2(0.052, 0.082 * max(uLids, 0.1)))));
    }
    // the line follows the edge of the dark across him
    float at = p.x * uWay * -1.0 + (texture2D(uNoise, p * 0.8).r - 0.5) * 0.25;
    float drawn = smoothstep(0.0, 0.08, uDrawn * 1.5 - 0.72 - at * -1.0);
    float grit = 0.5 + 0.5 * smoothstep(0.32, 0.62, texture2D(uNoise, p * 2.3 + hash(take)).r);
    float left = smoothstep(uRubbed * 1.15 - 0.14, uRubbed * 1.15, texture2D(uNoise, vAt * 1.1).g + 0.02);
    float ink = max(max(line, tuft * 0.85) , inner * 0.6) * drawn * grit * left;
    float seen = max(ink, eyes * smoothstep(0.25, 0.6, uDrawn) * (1.0 - smoothstep(0.75, 1.0, uRubbed)));
    if (seen < 0.01) discard;
    gl_FragColor = vec4(vec3(0.74, 0.80, 0.84), seen * 0.95);
  }`;

/** How far the dark has got with him: the line that draws him, and what rubs it off, 0..1. */
export type Chalked = { drawn: number; rubbed: number; lids: number; look: number; hop: number };

/** What the dark makes of him: one more pale outline among those of everything else it took, that still blinks. */
export class Chalk {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  constructor(air: AirUniforms) {
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
      uniforms: { ...air, uDrawn: { value: 0 }, uRubbed: { value: 0 }, uLids: { value: 1 }, uWay: { value: 1 }, uLook: { value: 0 } },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), m);
    this.mesh.renderOrder = 7;
    this.mesh.visible = false;
  }
  /** `way`: 1 when the dark comes from the left. */
  draw(c: Chalked | null, at: THREE.Vector3, way: number) {
    this.mesh.visible = c !== null && c.drawn > 0;
    if (!c) return;
    this.mesh.position.set(at.x, at.y + c.hop, 0.55);
    const u = this.mesh.material.uniforms;
    u.uDrawn.value = c.drawn;
    u.uRubbed.value = c.rubbed;
    u.uLids.value = c.lids;
    u.uLook.value = c.look;
    u.uWay.value = way;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
