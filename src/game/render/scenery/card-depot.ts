import * as THREE from "three";
import type { Builder, Paint, Place } from "../builder";
import type { Random } from "../random";
import { solidsOf } from "./ground";
import { hangs, type Stage } from "./shared";

const FACE = ["#8d8c80", "#7a7b73", "#98948a", "#6f746f"];
const FAR_FACE = ["#5c605b", "#686a62", "#525955"];
const STEEL: Paint = { color: "#23272a", wear: 0.5, shine: 0.4 };

/** A project card with nothing on it yet: picture frame, title and two lines of text, in relief. */
function card(set: Builder, w: number, h: number, paint: Paint, place: Place, detail = true) {
  set.slab(w, h, 0.14, 0.22, paint, place);
  if (!detail) return;
  const dark: Paint = { color: "#1b1e1d", wear: 0.6 };
  const inset = (dx: number, dy: number, iw: number, ih: number, p: Paint) => {
    // on the card's own face, whatever way it leans
    const c = Math.cos(place.rz ?? 0);
    const s = Math.sin(place.rz ?? 0);
    const cy = Math.cos(place.ry ?? 0);
    const sy = Math.sin(place.ry ?? 0);
    const lx = (dx * c - dy * s);
    const front = 0.075;
    set.slab(iw, ih, 0.05, Math.min(0.08, ih / 2.2), p, { ...place, x: (place.x ?? 0) + lx * cy + front * sy, y: (place.y ?? 0) + dx * s + dy * c, z: (place.z ?? 0) - lx * sy + front * cy });
  };
  inset(0, h * 0.16, w * 0.86, h * 0.5, dark);
  inset(-w * 0.18, -h * 0.2, w * 0.5, h * 0.06, dark);
  inset(-w * 0.06, -h * 0.31, w * 0.74, h * 0.035, dark);
  inset(-w * 0.13, -h * 0.38, w * 0.6, h * 0.035, dark);
}

function hanging(set: Builder, rnd: Random, x: number, bottom: number, z: number, w: number, h: number, faces: string[], ceiling: number) {
  const rail = ceiling - 1.2;
  // some lost a cable and hang crooked
  const crooked = rnd() > 0.74;
  const rz = crooked ? rnd.pick([-1, 1]) * rnd.range(0.35, 0.6) : rnd.range(-0.05, 0.05);
  card(set, w, h, { color: rnd.pick(faces), wear: 0.8 }, { x, y: bottom + h / 2, z, rz, ry: rnd.range(-0.35, 0.35) });
  for (const d of crooked ? [Math.sin(rz) * -h * 0.4 + (rz > 0 ? w * 0.32 : -w * 0.32)] : [-w * 0.32, w * 0.32]) set.cable([x + d, bottom + h * 0.98, z], [x + d, rail, z], 0, 0.035, STEEL, 2);
}

/** Where cards wait to be published: stacked, leaning, hanging from rails. */
export function cardDepot(stage: Stage) {
  const { ceiling } = stage;
  const { near, far, section, rnd, level, floorAt } = stage;
  const { fromX, toX } = section;

  solidsOf(stage, (s) => {
    const cx = s.x + s.w / 2;
    if (s.kind === "wall" || s.h > 1.5) {
      // a pack of cards on edge, held in a steel frame
      const n = Math.max(2, Math.round(s.w / 0.32));
      const t = s.w / n;
      for (let i = 0; i < n; i++) near.add(new THREE.BoxGeometry(t - 0.05, s.h - 0.05 - rnd.range(0, 0.06), 2.9), { color: rnd.pick(FACE), wear: 0.9 }, { x: s.x + t * (i + 0.5), y: s.y + s.h / 2 - 0.04, z: -0.4 });
      near.block(s.x, s.y + s.h - 0.1, -0.4, s.w, 0.1, 3.1, STEEL);
      near.block(s.x, s.y, 1.0, 0.1, s.h, 0.14, STEEL).block(s.x + s.w - 0.1, s.y, 1.0, 0.1, s.h, 0.14, STEEL);
      return;
    }
    let y = s.y;
    const top = s.y + s.h;
    const n = Math.max(1, Math.round(s.h / 0.2));
    for (let i = 0; i < n; i++, y += s.h / n) {
      const last = i === n - 1;
      near.slab(s.w - (last ? 0 : rnd.range(0, 0.1)), 2.8, s.h / n - 0.02, 0.2, { color: rnd.pick(FACE), wear: 0.8 }, { x: cx, y: y + s.h / n / 2, z: -0.3, rx: -Math.PI / 2, rz: last ? 0 : rnd.range(-0.03, 0.03) });
    }
    if (hangs(level, s)) for (const x of [s.x + 0.3, s.x + s.w - 0.3]) near.cable([x, top, -1.2], [x, ceiling - 1, -1.2], 0, 0.04, STEEL, 2);
  });

  // rails overhead, and what still hangs from them
  for (const z of [-3.6, -8, -15]) (z > -5 ? near : far).block(fromX, ceiling - 1.3, z, toX - fromX, 0.2, 0.26, STEEL);
  for (let x = fromX + 2; x < toX - 1; x += rnd.range(4.2, 7)) hanging(near, rnd, x, rnd.range(4.4, 6.4), -3.7, rnd.range(2.4, 3.2), rnd.range(2.2, 3), FACE, ceiling);
  for (let x = fromX - 3; x < toX + 3; x += rnd.range(3.8, 5.6)) hanging(far, rnd, x, rnd.range(1.6, 5.5), -8, rnd.range(3.4, 4.8), rnd.range(3, 4.4), FAR_FACE, ceiling);
  for (let x = fromX - 6; x < toX + 6; x += rnd.range(6, 9)) hanging(far, rnd, x, rnd.range(-1, 4), -15, rnd.range(6, 8), rnd.range(5.5, 8), FAR_FACE, ceiling);

  // stacks on the floor behind the path, and a few leaning on each other
  for (let x = fromX + 1.5; x < toX - 2; x += rnd.range(3.6, 6.4)) {
    const y = floorAt(x);
    if (y === null || floorAt(x + 1.6) === null || floorAt(x - 1.6) === null) continue;
    if (rnd() > 0.42) {
      const n = 3 + Math.floor(rnd() * 8);
      for (let i = 0; i < n; i++) near.slab(2.6, 1.9, 0.13, 0.18, { color: rnd.pick(FACE), wear: 0.8 }, { x: x + rnd.range(-0.12, 0.12), y: y + 0.07 + i * 0.14, z: -4.4, rx: -Math.PI / 2, rz: rnd.range(-0.12, 0.12) });
    } else {
      card(near, 2.5, 3.1, { color: rnd.pick(FACE), wear: 0.8 }, { x, y: y + 1.45, z: -4.6, rz: 0.26, ry: 0.2 });
      card(near, 2.3, 2.7, { color: rnd.pick(FACE), wear: 0.8 }, { x: x + 0.75, y: y + 1.28, z: -4.3, rz: 0.37, ry: 0.1 });
    }
  }
  // shelving far back
  for (let x = fromX - 4; x < toX + 6; x += 8.5) {
    far.block(x, -4, -24, 0.7, 24, 0.7, STEEL);
    for (let y = 1; y < 14; y += 4.2) far.block(x, y, -24, 8.5, 0.3, 1.2, STEEL);
  }
}
