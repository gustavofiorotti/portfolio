import type { Builder, Paint } from "../builder";
import { random } from "../random";
import type { Glow } from "./fuse-room";
import { solidsOf } from "./ground";
import { hangs, type Stage } from "./shared";

const GLASS: Paint = { color: "#5f8e94", shine: 1, glow: 0.07, wear: 0.25 };
const DEEP: Paint = { color: "#355a62", shine: 1, glow: 0.04, wear: 0.3 };
const RIM: Paint = { color: "#d3ecea", shine: 1, glow: 0.4, wear: 0.05 };
const FRAME: Paint = { color: "#39474a", shine: 0.7, wear: 0.6 };
const SKY: Paint = { color: "#8fc3c4", glow: 0.16, shine: 0.6, wear: 0.5 };
const DOTS = ["#c8584a", "#c89a4a", "#6d9a5c"];

/** A window of the browser with nothing in it: a frame, its bar with the three dots, and a pane. */
function pane(set: Builder, x: number, y: number, z: number, w: number, h: number, paint: Paint, tilt = 0) {
  set.slab(w, h, 0.08, 0.18, paint, { x, y, z, rz: tilt });
  const bar = Math.min(0.5, h * 0.16);
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (dx: number, dy: number) => ({ x: x + dx * c - dy * s, y: y + dx * s + dy * c, z: z + 0.07, rz: tilt });
  set.slab(w, bar, 0.08, 0.12, FRAME, at(0, h / 2 - bar / 2));
  DOTS.forEach((color, i) => set.slab(bar * 0.36, bar * 0.36, 0.06, bar * 0.18, { color, glow: 0.12, wear: 0.4 }, { ...at(-w / 2 + bar * (0.6 + i * 0.55), h / 2 - bar / 2), z: z + 0.12 }));
  for (const e of [-1, 1]) set.slab(0.07, h - bar, 0.1, 0.03, FRAME, at((e * (w - 0.07)) / 2, -bar / 2));
  set.slab(w, 0.07, 0.1, 0.03, FRAME, at(0, -h / 2 + 0.035));
}

/** A wall of glass bricks: some let more light through than others. */
function bricks(set: Builder, s: { x: number; y: number; w: number; h: number }, rnd: Stage["rnd"]) {
  set.block(s.x, s.y, -0.4, s.w, s.h - 0.05, 2.5, FRAME);
  set.block(s.x - 0.04, s.y + s.h - 0.08, -0.4, s.w + 0.08, 0.08, 2.62, RIM);
  const cols = Math.max(1, Math.round(s.w / 0.8)), rows = Math.max(1, Math.round((s.h - 0.1) / 0.8));
  const w = s.w / cols, h = (s.h - 0.1) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const v = rnd();
    set.slab(w - 0.09, h - 0.09, 0.12, 0.09, v > 0.86 ? SKY : v > 0.4 ? GLASS : DEEP, { x: s.x + w * (i + 0.5), y: s.y + h * (j + 0.5), z: 0.86 });
  }
}

/** All that the page once wanted to be made of glass. Two floors of it, and the lower one shows through. */
export function glassHall(stage: Stage): Glow[] {
  const { near, far, section, rnd, level, floorAt, ceiling } = stage;
  const { fromX, toX } = section;
  // its own dice: moving a wall changes nothing else
  const cuts = random(Math.round(fromX) + 53);
  solidsOf(stage, (s) => {
    if (s.kind === "wall" || !hangs(level, s) || s.h > 0.6) return bricks(near, s, cuts);
    // a floor of panes on a steel frame, bright along its edge
    const n = Math.max(1, Math.round(s.w / 2.1)), w = s.w / n;
    for (let i = 0; i < n; i++) near.block(s.x + i * w + 0.03, s.y + 0.06, -0.4, w - 0.06, s.h - 0.06, 2.4, cuts() > 0.5 ? GLASS : DEEP);
    near.block(s.x, s.y + s.h - 0.05, 0.83, s.w, 0.05, 0.04, RIM);
    near.block(s.x, s.y - 0.08, 0.72, s.w, 0.12, 0.12, FRAME);
    for (let i = 0; i <= n; i++) near.block(s.x + i * w - 0.04, s.y - 0.1, -0.4, 0.08, 0.16, 2.3, FRAME);
    for (const x of s.w > 5 ? [s.x + 0.3, s.x + s.w / 2, s.x + s.w - 0.3] : [s.x + 0.2, s.x + s.w - 0.2]) near.cable([x, s.y + s.h, -1.45], [x, ceiling, -1.45], 0, 0.03, FRAME, 2);
  });

  const glows: Glow[] = [];
  // cabinets with nothing left in them, one of them still with its light on
  for (let x = fromX + 3, i = 0; x < toX - 2; x += rnd.range(5.4, 7.6), i++) {
    const y = floorAt(x);
    if (y === null || floorAt(x - 1.4) !== y || floorAt(x + 1.4) !== y) continue;
    const h = rnd.range(2.7, 3.5), w = rnd.range(1.7, 2.4);
    near.block(x - w / 2, y, -4.9, w, 0.35, 1.2, FRAME);
    near.block(x - w / 2 + 0.05, y + 0.35, -5.3, w - 0.1, h, 0.06, i % 3 ? DEEP : SKY);
    for (const e of [-1, 1]) near.block(x + e * (w / 2 - 0.05) - 0.04, y + 0.35, -4.4, 0.08, h, 0.08, FRAME);
    near.block(x - w / 2, y + 0.35 + h, -4.9, w, 0.12, 1.2, FRAME);
    near.slab(0.05, h * 0.8, 0.02, 0.02, RIM, { x: x - w * 0.22, y: y + 0.35 + h / 2, z: -4.38, rz: -0.22 });
    if (i % 3 === 0) glows.push({ x, y: y + h, z: -3.9 });
  }
  // the hall itself: ribs of a greenhouse, and windows hung in it one behind the other
  for (let x = fromX - 4; x < toX + 5; x += 9.5) {
    far.block(x, -16, -12, 0.45, ceiling + 18, 0.45, FRAME);
    for (const [a, b] of [[0.36, 3.6], [0.72, 7]]) far.slab(6, 0.22, 0.22, 0.05, FRAME, { x: x + b * 0.7, y: ceiling - 1.4 + a * 2, z: -12, rz: a });
  }
  for (const y of [-7, -1.5, 4.2, 9.6]) far.block(fromX - 6, y, -12.2, toX - fromX + 12, 0.16, 0.2, FRAME);
  for (const [z, size, step, low] of [[-9, 2.6, 6.5, 1], [-16, 5, 9, -5], [-25, 8, 13, -6]]) {
    for (let x = fromX - 3; x < toX + 5; x += step * rnd.range(0.8, 1.25)) {
      const w = size * rnd.range(0.9, 1.5), y = low + rnd.range(0.12, 0.9) * (ceiling + 1 - low);
      pane(far, x, y, z + rnd.range(-1, 1), w, w * rnd.range(0.58, 0.74), rnd() > 0.7 ? SKY : rnd() > 0.5 ? GLASS : DEEP, rnd() > 0.75 ? rnd.range(-0.14, 0.14) : 0);
    }
  }
  return glows;
}
