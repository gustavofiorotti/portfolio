import * as THREE from "three";

/** Everything on this layer throws a shadow (and cuts the light shafts). */
export const CASTS = 1;
/** Meters along x: the widest view (18 m tall, 32 across) and what leans into it from outside. */
const SPAN = 40;
/** Meters across the light. */
const RISE = 20;

/** One depth map that follows the camera, seen from the light. */
export class ShadowMap {
  readonly target: THREE.WebGLRenderTarget;
  private readonly camera = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, RISE / 2, -RISE / 2, 1, 50);
  private readonly material = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private readonly bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4985, 0, 0, 0, 1);
  private readonly center = new THREE.Vector3();

  constructor(size: number) {
    const depth = new THREE.DepthTexture(size, size / 2, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(size, size / 2, { depthTexture: depth, generateMipmaps: false });
    this.camera.layers.set(CASTS);
    this.camera.up.set(0, 0, 1);
  }

  get texture(): THREE.DepthTexture {
    return this.target.depthTexture as THREE.DepthTexture;
  }

  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, x: number, y: number, dir: THREE.Vector3, out: THREE.Matrix4) {
    // whole texels only, so the shadow's edge does not crawl while the camera moves
    const texel = SPAN / this.target.width;
    this.center.set(Math.round(x / texel) * texel, Math.round(y / texel) * texel, -1);
    this.camera.position.copy(this.center).addScaledVector(dir, 25);
    this.camera.lookAt(this.center);
    this.camera.updateMatrixWorld();
    out.copy(this.bias).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
    scene.overrideMaterial = this.material;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
  }
}
