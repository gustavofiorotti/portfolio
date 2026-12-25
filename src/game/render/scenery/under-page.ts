import * as THREE from "three";
import { extrasOf } from "../cast";
import { letter } from "../letters";
import { solidsOf } from "./ground";
import { hangs, type Stage } from "./shared";

const PAPER = ["#8a948f", "#7b8582", "#979d94", "#6d7775"];
const INK = { color: "#2a3336", wear: 0.8, shine: 0.3 };
const FAR_INK = { color: "#3a474b", wear: 0.5 };
const WIRE = { color: "#12181a", wear: 0.3 };

/** The back of the home page: fallen type, stacks of paper and the wiring that kept it lit. */
export function underPage(stage: Stage) {
  const { ceiling } = stage;
  const { near, far, section, rnd, level, floorAt } = stage;
  const { fromX, toX } = section;

  // steps are reams of paper, each sheet block a little off
  solidsOf(stage, (s) => {
    let y = s.y;
    const top = s.y + s.h;
    while (y < top - 0.01) {
      const h = Math.min(top - y, rnd.range(0.1, 0.24));
      const last = y + h >= top - 0.01;
      const off = last ? 0 : rnd.range(-0.05, 0.05);
      near.add(new THREE.BoxGeometry(s.w - (last ? 0 : rnd.range(0, 0.08)), h - 0.015, 2.6 + rnd.range(-0.25, 0.25)), { color: rnd.pick(PAPER), wear: 0.7 }, { x: s.x + s.w / 2 + off, y: y + h / 2, z: -0.25, ry: last ? 0 : rnd.range(-0.03, 0.03) });
      y += h;
    }
    if (hangs(level, s)) for (const x of [s.x + 0.15, s.x + s.w - 0.15]) near.cable([x, top, -1], [x, ceiling, -1.3], 0, 0.025, WIRE, 2);
  });

  // fallen letters: the big ones right behind the path, the giants lost in the haze
  const word = ["g", "u", "f", "i"] as const;
  const [home] = extrasOf(level, "room").filter((e) => e.x >= fromX && e.x < toX);
  let x = home ? home.x + 10.5 : fromX + 3.2;
  word.forEach((ch, i) => {
    const s = [3.1, 2.7, 3.4, 2.9][i];
    const y = floorAt(x + 0.8) ?? 0;
    near.extrude(letter(ch), 0.26, INK, { x, y: y - 0.12, z: -4.1 - i * 0.25, s, rz: [-0.1, 0.16, -0.22, 0.09][i], ry: rnd.range(-0.25, 0.25), rx: -0.08 });
    x += s * 0.8 + rnd.range(1.4, 2.6);
  });
  for (let i = 0, gx = fromX - 8; gx < toX + 6; i++, gx += rnd.range(5.5, 9)) {
    const deep = i % 2 === 0;
    const s = deep ? rnd.range(12, 17) : rnd.range(6, 9);
    far.extrude(letter(rnd.pick(["a", "o", "{", "t", "/", "g"] as const)), 0.16, FAR_INK, { x: gx, y: -2.5, z: deep ? -27 : -14, s, rz: rnd.range(-0.35, 0.35), ry: rnd.range(-0.3, 0.3) });
  }
  // columns of the page's grid
  for (let gx = fromX - 4; gx < toX + 4; gx += 7.4) far.block(gx, -4, -19, 0.8, 26, 0.8, FAR_INK);

  // the underside of the page itself, with its lines
  for (let z = -16; z < 5; z += 2.6) near.block(fromX, ceiling + 0.1, z - 0.7, toX - fromX, 0.18, 0.9, INK);

  wires(stage, 11);
}

/** Cables hanging from the ceiling, some of them cut and dangling. */
export function wires({ near, far, section, rnd, ceiling }: Stage, count: number) {
  for (let i = 0; i < count; i++) {
    const x = rnd.range(section.fromX, section.toX);
    const z = rnd.range(-3.4, -8.5);
    const set = z > -5.5 ? near : far;
    const y = ceiling + 0.5;
    set.cable([x, y, z], [x + rnd.range(3, 7), y, z - rnd.range(-0.6, 0.6)], rnd.range(2.5, 6.2), rnd.range(0.025, 0.06), WIRE);
    if (rnd() > 0.45) set.cable([x + 1, y, z], [x + 1 + rnd.range(-0.7, 0.7), rnd.range(5, 8.5), z], -0.12, 0.03, WIRE, 8);
  }
}
