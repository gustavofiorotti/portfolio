import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const fragment = /* glsl */ `
  uniform vec2 uCenter;
  uniform float uShut, uAspect, uEven;
  varying vec2 vAt;
  void main() {
    float d = length((vAt - uCenter) * vec2(uAspect, 1.0));
    // a wide, soft edge: the dark comes in from the corners and ends on him
    float hole = (1.0 - uShut) * (length(vec2(uAspect, 1.0)) + length(uCenter * vec2(uAspect, 1.0)) + 0.9);
    float black = smoothstep(hole - 0.9, hole, d + 0.001);
    gl_FragColor = vec4(vec3(0.012, 0.013, 0.015), mix(max(black, smoothstep(0.85, 1.0, uShut)), uShut, uEven));
  }`;

/** Seconds it takes to open again once he is back. */
const OPEN = 0.6;

/** The black that closes on him when he dies and opens again where he comes back. */
export class Curtain {
  /** Its own group, ordered last: he is a group with an order too, and that counts before the mesh's. */
  readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private left = 0;

  /** `calm`: with reduced motion the whole picture dims at once, nothing closes in. */
  constructor(calm: boolean) {
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uCenter: { value: new THREE.Vector2() }, uShut: { value: 0 }, uAspect: { value: 1 }, uEven: { value: calm ? 1 : 0 } },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    this.mesh.frustumCulled = false;
    this.group.renderOrder = 100;
    this.group.add(this.mesh);
    this.mesh.visible = false;
  }

  /** `shut`: how closed it must be while he dies, or null while he lives. `at`: him, on the screen, -1..1. */
  draw(shut: number | null, at: THREE.Vector3, aspect: number, dt: number) {
    this.left = shut ?? Math.max(0, this.left - dt / OPEN);
    const u = this.mesh.material.uniforms;
    u.uShut.value = this.left * this.left * (3 - 2 * this.left);
    u.uAspect.value = aspect;
    u.uCenter.value.set(THREE.MathUtils.clamp(at.x, -0.8, 0.8), THREE.MathUtils.clamp(at.y, -0.8, 0.8));
    this.mesh.visible = this.left > 0;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
