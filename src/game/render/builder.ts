import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** How a surface reads: `glow` adds its own colour, `shine` is a worn reflection, `wear` its stains. */
export type Paint = { color: string; glow?: number; shine?: number; wear?: number };
export type Place = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };

const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const matrix = new THREE.Matrix4();
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const tint = new THREE.Color();

/** A rounded rectangle centered at the origin. */
export function roundRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const k = Math.min(r, w / 2, h / 2);
  s.moveTo(x + k, y).lineTo(x + w - k, y).quadraticCurveTo(x + w, y, x + w, y + k);
  s.lineTo(x + w, y + h - k).quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  s.lineTo(x + k, y + h).quadraticCurveTo(x, y + h, x, y + h - k);
  s.lineTo(x, y + k).quadraticCurveTo(x, y, x + k, y);
  return s;
}

/** Gathers painted shapes and hands them back as one geometry: one draw call for a whole set. */
export class Builder {
  private parts: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, paint: Paint, place: Place = {}): this {
    const g = source.index ? source.toNonIndexed() : source.clone();
    source.dispose();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.clearGroups();
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = place;
    matrix.compose(at.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), size.setScalar(s));
    g.applyMatrix4(matrix);
    const n = g.attributes.position.count;
    const color = new Float32Array(n * 3);
    const surface = new Float32Array(n * 3);
    tint.set(paint.color);
    for (let i = 0; i < n; i++) {
      color.set([tint.r, tint.g, tint.b], i * 3);
      surface.set([paint.glow ?? 0, paint.shine ?? 0, paint.wear ?? 0.6], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.setAttribute("aSurface", new THREE.BufferAttribute(surface, 3));
    this.parts.push(g);
    return this;
  }

  /** A block from its bottom-left-near corner, like the level's rects; `z` is its middle. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint): this {
    return this.add(new THREE.BoxGeometry(w, h, d), paint, { x: x + w / 2, y: y + h / 2, z });
  }

  /** A slab with rounded corners and a soft edge, facing the camera, centered. */
  slab(w: number, h: number, d: number, r: number, paint: Paint, place: Place): this {
    const b = Math.min(0.035, d / 4);
    const g = new THREE.ExtrudeGeometry(roundRect(w - b * 2, h - b * 2, r), { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -(d - b * 2) / 2);
    return this.add(g, paint, place);
  }

  /** A solid drawn flat and given depth: letters, brackets. */
  extrude(shape: THREE.Shape | THREE.Shape[], depth: number, paint: Paint, place: Place): this {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 26 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, paint, place);
  }

  cylinder(r: number, h: number, paint: Paint, place: Place, top = r, sides = 18): this {
    return this.add(new THREE.CylinderGeometry(top, r, h, sides), paint, place);
  }

  /** A cable hanging between two points; `sag` is how far its middle drops. */
  cable(a: [number, number, number], b: [number, number, number], sag: number, r: number, paint: Paint, steps = 14): this {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const points = Array.from({ length: 6 }, (_, i) => {
      const t = i / 5;
      return new THREE.Vector3().lerpVectors(from, to, t).setY(THREE.MathUtils.lerp(from.y, to.y, t) - sag * 4 * t * (1 - t));
    });
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, r, 6), paint);
  }

  get empty() {
    return this.parts.length === 0;
  }

  /** Like `build`, in one geometry per `width` meters of x: what is out of view is then not drawn. */
  buildAlong(width: number): THREE.BufferGeometry[] {
    const all = this.parts;
    const slots = new Map<number, THREE.BufferGeometry[]>();
    for (const p of all) {
      p.computeBoundingBox();
      const box = p.boundingBox as THREE.Box3;
      const n = Math.floor((box.min.x + box.max.x) / 2 / width);
      slots.set(n, [...(slots.get(n) ?? []), p]);
    }
    return [...slots.values()].map((parts) => {
      this.parts = parts;
      return this.build();
    });
  }

  build(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    g.computeBoundingSphere();
    return g;
  }
}
