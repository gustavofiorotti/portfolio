import * as THREE from "three";
import type { GufiView, LevelData, Section } from "../core/types";
import { ease } from "./spring";
import { sectionsAt } from "./themes";

const FOV = 27;
const HEIGHT = 8.2;
const OFFSET = 2.3;
/** On narrow screens the view widens until at least this much of the way ahead shows, in meters. */
const MIN_WIDTH = 11;
/** How far from the middle of the view he may get, up and down, as a part of its height. */
const TOP = 0.34;
const BOTTOM = 0.4;

export type Rig = { x: number; y: number; height: number; offset: number; ahead: number; ground: number; ready: boolean };
export const newRig = (): Rig => ({ x: 0, y: 0, height: HEIGHT, offset: OFFSET, ahead: 0, ground: 0, ready: false });

/**
 * Follows Gufi a little late and looks ahead of him. Its height follows the ground he last stood
 * on, not his jumps, so a hop does not shake the world; a long fall still pulls it down.
 */
export function follow(rig: Rig, g: GufiView, level: LevelData, aspect: number, zoom: number, dt: number, cut: boolean) {
  const { a, b, k } = sectionsAt(level.sections, g.x, g.y);
  const height = THREE.MathUtils.lerp(a.camera?.height ?? HEIGHT, b.camera?.height ?? HEIGHT, k);
  const above = (s: Section) => (zoom < 1 && s.camera?.phoneY !== undefined ? s.camera.phoneY : (s.camera?.offsetY ?? OFFSET) * zoom);
  const offset = THREE.MathUtils.lerp(above(a), above(b), k);
  const tight = zoom < 1 ? THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(height, 9, 13), 9, 13, zoom, 0.75) : 1;
  const visible = Math.max(height * tight, MIN_WIDTH / aspect);
  if (g.grounded || cut) rig.ground = g.y;
  // carried up by the air, higher than any jump: the view goes with him, a little ahead
  const lifted = g.y + Math.max(0, g.vy) * 0.25 - offset - visible * 0.2;
  const y = g.y < rig.ground - 0.4 ? Math.max(g.y, rig.ground - 2.2) : Math.max(rig.ground, lifted);
  const snap = cut || !rig.ready;
  rig.ready = true;
  rig.ahead = snap ? g.facing * 1.1 : ease(rig.ahead, g.facing * 1.1 + g.vx * 0.32, 1.5, dt);
  const half = (visible * aspect) / 2;
  const x = Math.min(Math.max(g.x + rig.ahead, half - 2.5), Math.max(half - 2.5, level.width - half + 2.5));
  rig.x = snap ? x : ease(rig.x, x, 3.6, dt);
  rig.height = snap ? visible : ease(rig.height, visible, 1.4, dt);
  rig.offset = snap ? offset : ease(rig.offset, offset, 1.4, dt);
  // the farther behind, the faster; and wherever he goes at once, he is never let out of the picture
  rig.y = snap ? y : ease(rig.y, y, lifted > rig.y ? 7 : 2.8 + Math.abs(y - rig.y) * 0.6, dt);
  const low = g.y + 1 - rig.offset - rig.height * TOP;
  const high = g.y - rig.offset + rig.height * BOTTOM;
  rig.y = Math.min(high, Math.max(low, rig.y));
}

/**
 * After the opening he stands near the left edge, where he came down, with the way open before him.
 * How far the picture stays to his right; he walks (`gone`, in meters) into its usual place.
 */
export function entrance(view: Pick<Rig, "height">, aspect: number, gone: number): number {
  const half = (view.height * aspect) / 2;
  return Math.max(0, half * 0.66 - 1.1) * (1 - THREE.MathUtils.smoothstep(Math.abs(gone), 0.3, 9));
}

/** Where a ball standing at (x, y) falls on a canvas of this size, in CSS pixels. */
export function onScreen(camera: THREE.PerspectiveCamera, x: number, y: number, diameter: number, width: number, height: number) {
  const center = new THREE.Vector3(x, y + diameter / 2, 0);
  const depth = center.clone().applyMatrix4(camera.matrixWorldInverse).z;
  center.project(camera);
  const pixels = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * -depth);
  return { x: ((center.x + 1) / 2) * width, y: ((1 - center.y) / 2) * height, size: diameter * pixels };
}

export function newCamera() {
  return new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
}

export function aim(camera: THREE.PerspectiveCamera, rig: Rig, time: number, still: boolean) {
  const dist = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  // a breath of drift, so depth never sits still
  const dx = still ? 0 : Math.sin(time * 0.23) * 0.09;
  const dy = still ? 0 : Math.sin(time * 0.31 + 1) * 0.05;
  const y = rig.y + rig.offset;
  camera.position.set(rig.x + dx, y + dist * 0.075 + dy, dist);
  camera.lookAt(rig.x + dx * 0.3, y, 0);
  camera.updateMatrixWorld();
}
