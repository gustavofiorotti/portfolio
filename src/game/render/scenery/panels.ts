import type { Builder, Paint } from "../builder";
import type { Random } from "../random";

/** From this height on a wall is built of plates: a single face that tall reads as a hole in the picture. */
export const TALL = 5.5;

const CORE: Paint = { color: "#1d1c1f", wear: 0.6 };
const PLATES = ["#6f6a63", "#625f5d", "#7a7167", "#5a5a5c"];
const RUST = "#80583c";
/** The iron on the corners, rubbed bare: it is what the light catches. */
const EDGE: Paint = { color: "#a3937c", shine: 0.8, wear: 1, glow: 0.05 };
const BOLT: Paint = { color: "#b5a58c", shine: 0.8, wear: 0.6, glow: 0.06 };
const GRILLE: Paint = { color: "#121214", wear: 0.4 };
const PIPE: Paint = { color: "#6d4a35", shine: 0.5, wear: 0.9 };

const BOLT_SIZE = 0.055;

export type Wall = { x: number; y: number; w: number; h: number };

/** Riveted plates on a wall's face, `z` the face itself: uneven, one lost here and there, iron on the corners. */
export function plated(set: Builder, wall: Wall, z: number, rnd: Random) {
  const { x, y, w, h } = wall;
  const rim = Math.min(0.13, w * 0.16);
  let from = y + 0.08;
  const end = y + h - 0.08;
  for (let i = 0; from < end - 0.05; i++) {
    let tall = rnd.range(0.95, 1.9);
    // no sliver left over for the last one
    if (end - from - tall < 0.6) tall = end - from;
    const cx = x + w / 2;
    const cy = from + tall / 2;
    const lost = i > 0 && w > 1.4 && rnd() < 0.14;
    if (lost) {
      // the ribs behind the plate that fell
      for (let k = 0; k < 4; k++) set.block(x + rim, from + (tall * (k + 0.5)) / 4, z - 0.03, w - rim * 2, 0.06, 0.05, { color: "#3c3a3a", wear: 0.9 });
    } else {
      set.slab(w - rim * 1.4, tall - 0.05, 0.07, 0.05, { color: rnd() < 0.2 ? RUST : rnd.pick(PLATES), shine: 0.35, wear: 1, glow: 0.03 }, { x: cx, y: cy, z: z + 0.015, rz: rnd.range(-0.004, 0.004) });
      for (const side of [-1, 1]) for (const up of [-1, 1]) {
        const bx = cx + side * (w / 2 - rim - 0.1);
        set.block(bx - BOLT_SIZE / 2, cy + up * (tall / 2 - 0.13) - BOLT_SIZE / 2, z + 0.07, BOLT_SIZE, BOLT_SIZE, 0.04, BOLT);
      }
      if (w > 1.4 && tall > 1.2 && rnd() < 0.4) for (let k = 0; k < 5; k++) set.block(cx - w * 0.22, cy - 0.3 + k * 0.13, z + 0.06, w * 0.44, 0.06, 0.03, GRILLE);
    }
    from += tall;
  }
  for (const side of [0, 1]) set.block(x + side * (w - rim), y, z + 0.03, rim, h, 0.12, EDGE);
}

/** A wall of the place: a dark core, plates on its face, and a pipe going up it when there is room. */
export function panelled(set: Builder, wall: Wall, rnd: Random) {
  const { x, y, w, h } = wall;
  set.block(x, y, -0.4, w, h, 2.6, CORE);
  plated(set, wall, 0.9, rnd);
  // where it ends in the air: a beam under it, proud of the plates
  set.block(x - 0.05, y - 0.02, -0.38, w + 0.1, 0.2, 2.76, EDGE);
  set.block(x - 0.05, y + h - 0.12, -0.38, w + 0.1, 0.14, 2.76, EDGE);
  if (w >= 1.8) {
    const px = x + w * 0.76;
    set.cylinder(0.075, h - 0.3, PIPE, { x: px, y: y + h / 2, z: 1.06 }, 0.075, 10);
    for (let at = y + 0.7; at < y + h; at += 2.4) set.block(px - 0.13, at, 1.03, 0.26, 0.09, 0.2, EDGE);
  }
}
