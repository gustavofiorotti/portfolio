import * as THREE from "three";
import type { Spot } from "../core/types";
import { glints } from "./prowl";
import { brokenBulb } from "./broken-bulb";
import { brokenSwitch } from "./broken-switch";

/** Px from the lens to the page: far enough for the thing to keep its shape near a corner of the screen. */
const DIST = 700;
const SPARKS = 16;
const GRAVITY = 520; // px/s²
/** How far in front of the wall Gufi passes: clear of the wires and the key. */
const FRONT = 60;

/** What is left of a light, in px, y up, around where the light was. */
export type Broken = {
  root: THREE.Group;
  /** Where it spits from. */
  tip: THREE.Vector3;
  /** It moves a little: shaken by a spit, and hanging loose. `kick` 0..1. */
  sway(s: number, kick: number): void;
};

const seeded = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * What Bobby left of the light, for Gufi to go and look at in the opening: solid, on the very spot of
 * the page where the light was. It has its own picture, in px of the page and in front of the game's,
 * lit only by the bit of light he brings along and by its own sparks.
 */
export class BrokenLight {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(20, 1, 10, 3000);
  private readonly broken: Broken;
  private readonly his = new THREE.PointLight("#ffd9b0", 0, 0, 0);
  private readonly arc = new THREE.PointLight("#a9ccff", 0, 0, 0);
  private readonly rim = new THREE.DirectionalLight("#ffe2c0", 0);
  private readonly bits: THREE.Mesh[];
  /** Gufi himself is in the game's picture, under this one: his outline cuts the wall behind him out of it. */
  private readonly outline = new THREE.Mesh(new THREE.CircleGeometry(0.47, 40), new THREE.MeshBasicMaterial({ colorWrite: false }));

  constructor(private readonly renderer: THREE.WebGLRenderer, glass: boolean) {
    this.broken = glass ? brokenBulb() : brokenSwitch();
    const bit = new THREE.BoxGeometry(1, 1, 1);
    const hot = new THREE.MeshBasicMaterial({ color: "#e6f0ff" });
    this.bits = Array.from({ length: SPARKS }, () => new THREE.Mesh(bit, hot));
    for (const b of this.bits) b.visible = false;
    this.rim.position.set(-0.6, 1, 0.35);
    this.outline.renderOrder = -1;
    this.scene.add(this.outline, this.broken.root, this.his, this.arc, this.rim, ...this.bits);
    // in the dark of the first second, or it would be a hitch as he gets there
    renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  /** Over what is already drawn. `s`: seconds into the opening; `gufi`: where he is on the page. */
  draw(at: { x: number; y: number }, gufi: Spot, s: number, width: number, height: number) {
    const { near, spit, since, lit } = glints(at, gufi, s);
    if (lit <= 0.004) return;
    const { camera, broken } = this;
    broken.sway(s, spit);
    this.his.position.set(gufi.x - at.x, at.y - gufi.y + gufi.size * 0.35, gufi.size * 0.9);
    const k = 1 - FRONT / DIST; // nearer the lens, the same place and size on the page
    this.outline.position.set((gufi.x - at.x) * k, (at.y - gufi.y) * k, FRONT);
    this.outline.scale.setScalar(gufi.size * k);
    this.his.intensity = near * 2.6;
    this.rim.intensity = near * 0.7;
    this.arc.position.copy(broken.tip).add(new THREE.Vector3(0, 4, 26));
    this.arc.intensity = spit * 5;
    this.bits.forEach((b, i) => {
      const life = 0.22 + seeded(i) * 0.4;
      b.visible = since >= 0 && since < life;
      if (!b.visible) return;
      const a = (0.1 + seeded(i + 40) * 0.8) * Math.PI, f = 70 + seeded(i + 80) * 170;
      const vx = Math.cos(a) * f, vy = Math.sin(a) * f - GRAVITY * since;
      b.position.copy(broken.tip);
      b.position.x += vx * since;
      b.position.y += Math.sin(a) * f * since - (GRAVITY * since * since) / 2;
      b.position.z += (seeded(i + 120) - 0.3) * 90 * since;
      b.rotation.z = Math.atan2(vy, vx);
      const left = 1 - since / life;
      b.scale.set(1.5 + 6 * left, 0.5 + left, 1);
    });
    // 1:1 px at the page's depth, the lens right in front of it wherever it is on the screen
    const w = 2 * Math.max(at.x, width - at.x), h = 2 * Math.max(at.y, height - at.y);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / DIST));
    camera.aspect = w / h;
    camera.setViewOffset(w, h, w / 2 - at.x, h / 2 - at.y, width, height);
    camera.position.z = DIST;
    camera.updateProjectionMatrix();
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.scene, camera);
    this.renderer.autoClear = true;
  }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
  }
}
