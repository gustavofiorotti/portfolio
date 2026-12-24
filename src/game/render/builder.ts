import * as THREE from "three";
import { recut, sidesFor, type Detail } from "./detail";

/** How a surface reads: `glow` adds its own colour, `shine` is a worn reflection, `wear` its stains. */
export type Paint = { color: string; glow?: number; shine?: number; wear?: number };
export type Place = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number };

const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const matrix = new THREE.Matrix4();
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const flat = new THREE.Matrix3();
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

/** Meters it takes the light to die out down the side of the ground. */
const FADE = 3.2;

type Part = { /** How far inside the ground each vertex is, 0..1; none for everything else. */ deep?: number[]; position: Float32Array; normal: Float32Array; index: ArrayLike<number> | null; paint: number[]; middle: number; level: number };

/** `glow` is stored in a byte: this is the brightest one. The shader undoes it (world-material.ts). */
export const MAX_GLOW = 2;

// a box without its back: the camera is always in front, and nothing here turns round
const BOX = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const faces = 5 * 4; // +x -x +y -y +z
  return { position: g.attributes.position.array.slice(0, faces * 3), normal: g.attributes.normal.array.slice(0, faces * 3), index: Array.from(g.index!.array.slice(0, 5 * 6)) };
})();

/** The outline of a rounded rectangle and the way out at each of its points. */
function corners(w: number, h: number, r: number, steps: number) {
  const k = Math.min(r, w / 2, h / 2);
  const out: number[][] = [];
  for (const [cx, cy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= steps; i++) {
      const a = (from + i / steps) * (Math.PI / 2);
      const c = Math.cos(a), s = Math.sin(a);
      out.push([cx * (w / 2 - k) + c * k, cy * (h / 2 - k) + s * k, c, s]);
    }
  }
  return out;
}

/**
 * Gathers painted shapes and hands them back as one geometry: one draw call for a whole set. It
 * writes compact buffers itself (24 bytes a vertex): the level is long, and it is all in memory.
 */
export class Builder {
  private parts: Part[] = [];

  /** `lift`: everything is drawn this much higher than asked. */
  constructor(private readonly lift = 0, private readonly detail: Detail = "full") {}

  /** Puts raw arrays in place. They are copied, never kept. */
  private put(position: ArrayLike<number>, normal: ArrayLike<number>, index: ArrayLike<number> | null, paint: Paint, place: Place): this {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = place;
    matrix.compose(at.set(x, y + this.lift, z), quat.setFromEuler(euler.set(rx, ry, rz)), size.setScalar(s));
    const m = matrix.elements;
    const n = flat.setFromMatrix4(matrix).elements;
    const count = position.length;
    const p = new Float32Array(count), q = new Float32Array(count);
    let low = Infinity, high = -Infinity, bottom = Infinity, top = -Infinity;
    for (let i = 0; i < count; i += 3) {
      const a = position[i], b = position[i + 1], c = position[i + 2];
      const px = m[0] * a + m[4] * b + m[8] * c + m[12];
      p[i] = px;
      const py = m[1] * a + m[5] * b + m[9] * c + m[13];
      p[i + 1] = py;
      if (py < bottom) bottom = py;
      if (py > top) top = py;
      p[i + 2] = m[2] * a + m[6] * b + m[10] * c + m[14];
      if (px < low) low = px;
      if (px > high) high = px;
      const e = normal[i] / s, f = normal[i + 1] / s, g = normal[i + 2] / s;
      q[i] = n[0] * e + n[3] * f + n[6] * g;
      q[i + 1] = n[1] * e + n[4] * f + n[7] * g;
      q[i + 2] = n[2] * e + n[5] * f + n[8] * g;
    }
    tint.set(paint.color);
    // square roots: a byte is too coarse for the dark end otherwise
    const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
    this.parts.push({
      position: p, normal: q, index, middle: (low + high) / 2, level: (bottom + top) / 2,
      paint: [byte(Math.sqrt(tint.r)), byte(Math.sqrt(tint.g)), byte(Math.sqrt(tint.b)), byte((paint.glow ?? 0) / MAX_GLOW), byte(paint.shine ?? 0), byte(paint.wear ?? 0.6)],
    });
    return this;
  }

  add(shape: THREE.BufferGeometry, paint: Paint, place: Place = {}): this {
    const source = recut(shape, place.s ?? 1, this.detail);
    this.put(source.attributes.position.array, source.attributes.normal.array, source.index?.array ?? null, paint, place);
    source.dispose();
    return this;
  }

  /** A block from its bottom-left-near corner, like the level's rects; `z` is its middle. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint): this {
    const p = new Float32Array(BOX.position.length);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = BOX.position[i] * w;
      p[i + 1] = BOX.position[i + 1] * h;
      p[i + 2] = BOX.position[i + 2] * d;
    }
    return this.put(p, BOX.normal, BOX.index, paint, { x: x + w / 2, y: y + h / 2, z });
  }

  /** Ground, from its top down to `y`: worn and lit along the top, and black, with no line between, a little further down. */
  earth(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint): this {
    const lit = Math.min(FADE, h);
    this.block(x, y + h - lit, z, w, lit, d, paint);
    const part = this.parts[this.parts.length - 1];
    const top = y + h + this.lift;
    part.deep = [];
    for (let i = 1; i < part.position.length; i += 3) part.deep.push(Math.min(1, (top - part.position[i]) / FADE));
    if (h <= lit) return this;
    this.block(x, y, z, w, h - lit, d, paint);
    this.parts[this.parts.length - 1].deep = new Array(BOX.position.length / 3).fill(1);
    return this;
  }

  /** A slab with rounded corners and a soft edge, facing the camera, centered. */
  slab(w: number, h: number, d: number, r: number, paint: Paint, place: Place): this {
    const across = Math.min(w, h) * (place.s ?? 1);
    // on a phone the soft edge of a small thing, or of one in the haze, is thinner than a pixel
    const hard = this.detail === "far" || (this.detail === "near" && across < 0.45);
    const b = hard ? 0 : Math.min(0.035, d / 4);
    const edge = corners(w - b * 2, h - b * 2, r, this.detail === "full" ? (across > 0.5 ? 4 : 2) : Math.ceil(sidesFor(Math.min(r, w / 2, h / 2) * (place.s ?? 1), across > 0.5 ? 16 : 8, this.detail, 4) / 4));
    const n = edge.length;
    const p: number[] = [], q: number[] = [], index: number[] = [];
    const ring = (out: number, z: number, side: number, front: number) => {
      for (const [x, y, c, s] of edge) {
        p.push(x + c * out, y + s * out, z);
        q.push(c * side, s * side, front);
      }
    };
    ring(0, d / 2, 0, 1); // face
    if (!hard) {
      ring(0, d / 2, 0.6, 0.8); // soft edge
      ring(b, d / 2 - b, 0.8, 0.6);
    }
    ring(b, d / 2 - b, 1, 0); // side
    ring(b, -d / 2, 1, 0);
    for (let i = 1; i < n - 1; i++) index.push(0, i, i + 1);
    for (const at of hard ? [n] : [n, n * 3]) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      index.push(at + i, at + n + i, at + j, at + j, at + n + i, at + n + j);
    }
    return this.put(p, q, index, paint, place);
  }

  /** A solid drawn flat and given depth: letters, brackets. */
  extrude(shape: THREE.Shape | THREE.Shape[], depth: number, paint: Paint, place: Place): this {
    // a round letter is one curve of twice as many sides
    const size = new THREE.Box2().setFromPoints([shape].flat().flatMap((one) => one.getPoints(4))).getSize(new THREE.Vector2());
    const steps = Math.ceil(sidesFor((Math.max(size.x, size.y) / 2) * (place.s ?? 1), 32, this.detail, 10) / 2);
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: steps });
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
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, r, this.detail === "full" || r >= 0.06 ? 5 : this.detail === "near" ? 4 : 3), paint);
  }

  get empty() {
    return this.parts.length === 0;
  }

  /** Like `build`, in one geometry per `width` meters of x (and `height` of y): what is out of view is then not drawn. */
  buildAlong(width: number, height = Infinity): THREE.BufferGeometry[] {
    const slots = new Map<string, Part[]>();
    for (const p of this.parts) {
      const n = `${Math.floor(p.middle / width)} ${Math.floor(p.level / height)}`;
      const slot = slots.get(n);
      if (slot) slot.push(p);
      else slots.set(n, [p]);
    }
    this.parts = [];
    return [...slots.values()].map(join);
  }

  build(): THREE.BufferGeometry {
    const parts = this.parts;
    this.parts = [];
    return join(parts);
  }
}

function join(parts: Part[]): THREE.BufferGeometry {
  let vertices = 0, corners = 0;
  for (const p of parts) {
    vertices += p.position.length / 3;
    corners += p.index ? p.index.length : p.position.length / 3;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Int8Array(vertices * 4), color = new Uint8Array(vertices * 4), surface = new Uint8Array(vertices * 4);
  const index = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  let v = 0, c = 0;
  for (const p of parts) {
    const n = p.position.length / 3;
    position.set(p.position, v * 3);
    for (let i = 0; i < n; i++) {
      const to = (v + i) * 4;
      for (let k = 0; k < 3; k++) {
        normal[to + k] = Math.round(p.normal[i * 3 + k] * 127);
        color[to + k] = p.paint[k];
        surface[to + k] = p.paint[3 + k];
      }
      surface[to + 3] = Math.round((p.deep?.[i] ?? 0) * 255);
    }
    if (p.index) for (let i = 0; i < p.index.length; i++) index[c++] = v + p.index[i];
    else for (let i = 0; i < n; i++) index[c++] = v + i;
    v += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
  g.setAttribute("color", new THREE.BufferAttribute(color, 4, true));
  g.setAttribute("aSurface", new THREE.BufferAttribute(surface, 4, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}
