import * as THREE from "three";
import type { LevelData } from "../core/types";
import { random, type Random } from "./random";

/**
 * What the light passes through on its way down: one strip seen from above, as long as the level,
 * where white is a gap in the ceiling. Under the page the gaps are the spaces between its lines of
 * text; in the depot, the ones between hanging cards. One texture for the whole level, so the
 * shafts cost a single fetch per step.
 */
export const CEILING = 13;
const MARGIN = 14;
/** The strip's extent in depth (z). */
const NEAR = 7;
const FAR = -17;
const HEIGHT = 192;

export type Cookie = { texture: THREE.DataTexture; /** x0, z0, 1/width, 1/depth */ box: THREE.Vector4 };

type Paint = (x: number, z: number, w: number, d: number, gain: number, soft: number) => void;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function paintSection(theme: string, from: number, to: number, paint: Paint, rnd: Random) {
  if (theme === "under-page") {
    // lines of text: long runs broken into words, with a wide gap where a paragraph ends
    for (let z = FAR; z < NEAR; z += 2.6) {
      let x = from + rnd.range(-1, 2);
      while (x < to) {
        const w = rnd.range(1.1, 3.4);
        if (rnd() > 0.32) paint(x, z, w, 1.5, rnd.range(0.55, 1), 0.32);
        x += w + rnd.range(0.45, 1.5) + (rnd() > 0.82 ? 3 : 0);
      }
    }
  } else if (theme === "card-depot") {
    // long slots between rows of cards
    for (let x = from; x < to; x += rnd.range(3.4, 6)) {
      const w = rnd.range(1.3, 2.9);
      paint(x, FAR, w, NEAR - FAR, rnd.range(0.7, 1), 0.5);
    }
  } else if (theme === "fuse-room") {
    // a few round-ish vents, far apart
    for (let x = from + 2; x < to; x += rnd.range(5, 8)) {
      for (let i = 0; i < 4; i++) paint(x + i * 0.75, -8, 0.46, 12, 0.9, 0.16);
    }
  } else {
    // one generous window over Bobby
    paint((from + to) / 2 - 3.6, -9, 3.1, 12, 1, 0.7);
    paint((from + to) / 2 + 0.1, -9, 3.1, 12, 1, 0.7);
  }
}

export function buildCookie(level: LevelData): Cookie {
  const x0 = -MARGIN;
  const width = level.width + MARGIN * 2;
  const W = 2048;
  const data = new Uint8Array(W * HEIGHT);
  const sx = W / width;
  const sz = HEIGHT / (NEAR - FAR);
  const paint: Paint = (x, z, w, d, gain, soft) => {
    const px0 = Math.max(0, Math.floor((x - soft - x0) * sx));
    const px1 = Math.min(W - 1, Math.ceil((x + w + soft - x0) * sx));
    const pz0 = Math.max(0, Math.floor((z - soft - FAR) * sz));
    const pz1 = Math.min(HEIGHT - 1, Math.ceil((z + d + soft - FAR) * sz));
    for (let j = pz0; j <= pz1; j++) {
      const wz = j / sz + FAR;
      const az = smooth(z - soft, z + soft, wz) * (1 - smooth(z + d - soft, z + d + soft, wz));
      for (let i = px0; i <= px1; i++) {
        const wx = i / sx + x0;
        const ax = smooth(x - soft, x + soft, wx) * (1 - smooth(x + w - soft, x + w + soft, wx));
        const k = j * W + i;
        data[k] = Math.max(data[k], ax * az * gain * 255);
      }
    }
  };
  level.sections.forEach((s, i) => {
    const from = i === 0 ? x0 : s.fromX;
    const to = i === level.sections.length - 1 ? x0 + width : s.toX;
    paintSection(s.theme, from, to, paint, random(31 + i * 7));
  });
  const texture = new THREE.DataTexture(data, W, HEIGHT, THREE.RedFormat, THREE.UnsignedByteType);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { texture, box: new THREE.Vector4(x0, FAR, 1 / width, 1 / (NEAR - FAR)) };
}

/** Tileable value noise (two octaves in R, one coarse in G): stains, grain and drifting mist. */
export function buildNoise(): THREE.DataTexture {
  const N = 128;
  const rnd = random(5);
  const lattice = (cells: number) => {
    const v = Array.from({ length: cells * cells }, () => rnd());
    return (x: number, y: number) => {
      const fx = (x / N) * cells;
      const fy = (y / N) * cells;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = smooth(0, 1, fx - ix);
      const ty = smooth(0, 1, fy - iy);
      const at = (a: number, b: number) => v[(b % cells) * cells + (a % cells)];
      return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
    };
  };
  const [a, b, c, d] = [lattice(8), lattice(19), lattice(64), lattice(5)];
  const data = new Uint8Array(N * N * 2);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 2;
      data[i] = (a(x, y) * 0.45 + b(x, y) * 0.3 + c(x, y) * 0.25) * 255;
      data[i + 1] = (d(x, y) * 0.65 + a(x, y) * 0.35) * 255;
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
