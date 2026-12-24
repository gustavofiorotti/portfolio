import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }`;
// the same light as the page's own pool (.game-pool, in opening.css), which it takes over from
const fragment = /* glsl */ `
  uniform float uPower;
  varying vec2 vUv;
  void main() {
    float r = length(vUv);
    float a = r < 0.46 ? mix(0.28, 0.12, r / 0.46) : 0.12 * max(0.0, 1.0 - (r - 0.46) / 0.54);
    gl_FragColor = vec4(mix(vec3(1.0, 0.84, 0.67), vec3(1.0, 0.89, 0.74), max(0.0, 1.0 - r * 2.0)) * a * uPower, 1.0);
  }`;

/** How far it reaches, in his own sizes. */
const REACH = 4.16;
/** Seconds it takes to go once he has landed: the place is waking up by then. */
const FADE = 2.4;

/**
 * The bit of light that comes down with him in the opening. It is painted behind him and before him,
 * so it always ends exactly at his fur, however he stretches, leans or swings.
 */
export class Aura {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private left = 0;

  constructor() {
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, uniforms: { uPower: { value: 0 } },
      // not "transparent": it has to be drawn before him, and he is not
      blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    // after the backdrop too, which only fills what nothing else covered
    this.mesh.renderOrder = 5.5;
    this.mesh.visible = false;
  }

  around(at: THREE.Vector3, size: number, tall: number, lean: number, camera: THREE.Camera) {
    this.left = 1;
    this.mesh.position.copy(at);
    this.mesh.quaternion.copy(camera.quaternion);
    this.mesh.rotateZ(-lean);
    this.mesh.scale.set((size * REACH) / Math.sqrt(tall), size * REACH * tall, 1);
  }

  draw(arriving: boolean, dt: number) {
    if (!arriving) this.left = Math.max(0, this.left - dt / FADE);
    this.mesh.visible = this.left > 0;
    this.mesh.material.uniforms.uPower.value = this.left * this.left * (3 - 2 * this.left);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
