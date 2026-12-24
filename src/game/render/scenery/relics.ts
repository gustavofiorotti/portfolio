import * as THREE from "three";
import type { Builder, Paint, Place } from "../builder";
import { extrasOf } from "../cast";
import { letter } from "../letters";
import type { Random } from "../random";
import { ROOM_HALF } from "./room";
import type { Stage } from "./shared";

/**
 * What was left of the site: the store room keeps every piece of the portfolio that was replaced.
 * Nobody explains it. The parts are recognisable from the page above, older and broken; Bobby's
 * traces get closer together the nearer Gufi is to him; and the logos that came before Gufi sit on
 * their shelves and open their eyes as he goes by.
 */
const FRAME: Paint = { color: "#6c7371", shine: 0.35, wear: 0.9 };
const PALE: Paint = { color: "#9a9b92", shine: 0.3, wear: 0.9 };
const DARK: Paint = { color: "#1a1e20", shine: 0.5, wear: 0.6 };
const MUTE: Paint = { color: "#4b5251", wear: 0.8 };
const RED: Paint = { color: "#7a2a24", wear: 0.9 };
const CLAY: Paint = { color: "#a08a76", shine: 0.5, wear: 0.6 };

/** A pair of eyes in the dark: the middle, and the ball it belongs to. */
export type Watcher = { x: number; y: number; z: number; r: number };

/** Draws things in their own flat frame (x right, y up from the foot) and leans the whole of it. */
class Leaning {
  constructor(private readonly set: Builder, private readonly at: Required<Pick<Place, "x" | "y" | "z">>, private readonly s: number, private readonly tilt = 0) {}
  private place(x: number, y: number, z: number): Place {
    const c = Math.cos(this.tilt), k = Math.sin(this.tilt);
    return { x: this.at.x + (x * c - y * k) * this.s, y: this.at.y + (x * k + y * c) * this.s, z: this.at.z + z * this.s, rz: this.tilt };
  }
  slab(w: number, h: number, d: number, r: number, paint: Paint, x: number, y: number, z = 0, turn = 0) {
    const p = this.place(x, y, z);
    this.set.slab(w * this.s, h * this.s, d * this.s, r * this.s, paint, { ...p, rz: this.tilt + turn });
    return this;
  }
  shape(shape: THREE.Shape | THREE.Shape[], depth: number, paint: Paint, x: number, y: number, z = 0, s = 1, turn = 0) {
    this.set.extrude(shape, depth, paint, { ...this.place(x, y, z), s: s * this.s, rz: this.tilt + turn });
    return this;
  }
}

const poly = (points: number[][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

type Relic = (set: Builder, at: { x: number; y: number; z: number }, rnd: Random, watchers: Watcher[]) => void;

/** A browser window with its page gone: the bar, three buttons, and a hole where the content was. */
const browser: Relic = (set, at, rnd) => {
  const w = new Leaning(set, at, 1.25, rnd.pick([-1, 1]) * rnd.range(0.07, 0.16));
  w.slab(3.6, 2.5, 0.16, 0.16, FRAME, 0, 1.25).slab(3.36, 1.86, 0.06, 0.06, DARK, 0, 1.03, 0.08);
  for (const i of [0, 1, 2]) w.slab(0.15, 0.15, 0.05, 0.075, i ? MUTE : RED, -1.55 + i * 0.24, 2.24, 0.1);
  w.slab(1.9, 0.2, 0.05, 0.1, MUTE, 0.45, 2.24, 0.1);
  // what is left of the glass
  w.shape(poly([[-1.68, 0.1], [-0.7, 0.1], [-1.05, 0.62], [-1.3, 0.55], [-1.68, 1.2]]), 0.02, PALE, 0, 0, 0.12);
  w.shape(poly([[1.68, 1.96], [0.9, 1.96], [1.2, 1.5], [1.68, 1.35]]), 0.02, PALE, 0, 0, 0.12);
};

/** The mouse pointer, dropped from the page and stuck in the floor. */
const cursor: Relic = (set, at, rnd) => {
  const arrow = poly([[0, 0], [0, -1.5], [0.36, -1.18], [0.6, -1.74], [0.86, -1.63], [0.62, -1.08], [1.08, -1.06]]);
  new Leaning(set, { ...at, y: at.y - 0.35 }, 1.9, rnd.range(-0.12, 0.12)).shape(arrow, 0.16, PALE, 0, 0, 0, 1, Math.PI + 0.36);
};

/** The year of commits, unplugged: a few days still glow. */
const commits: Relic = (set, at, rnd) => {
  const g = new Leaning(set, at, 1.1, rnd.range(-0.05, 0.05));
  g.slab(4.5, 2.05, 0.14, 0.12, MUTE, 0, 1.05);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) {
    const v = rnd();
    if (v < 0.1) continue; // fallen out
    const lit = v > 0.965;
    set.block(at.x + (-2.12 + i * 0.27) * 1.1, at.y + (0.17 + j * 0.26) * 1.1, at.z + 0.1, 0.22, 0.22, 0.06, lit ? { color: "#6fbf73", glow: 0.5, wear: 0.2 } : { color: v > 0.7 ? "#3c5a42" : v > 0.45 ? "#2f4336" : "#2a3231", wear: 0.8 });
  }
};

/** The dock: its tray, the icons that stayed and the one that did not. */
const dock: Relic = (set, at, rnd) => {
  const d = new Leaning(set, at, 1.2, -0.13);
  d.slab(4.2, 0.95, 0.5, 0.28, FRAME, 0, 0.75);
  for (const i of [0, 1, 3, 4]) d.slab(0.62, 0.62, 0.2, 0.17, i % 2 ? PALE : MUTE, -1.6 + i * 0.8, 0.95 + (i === 3 ? 0.35 : 0), 0.3, i === 3 ? 0.2 : 0);
  set.slab(0.75, 0.75, 0.24, 0.2, PALE, { x: at.x + 2.9, y: at.y + 0.36, z: at.z + 1, rz: rnd.range(0.5, 0.9) });
};

/** Letters of the lost page's sign, with its tubes long dead. */
const lost: Relic = (set, at) => {
  const four = poly([[0.5, 0], [0.72, 0], [0.72, 0.24], [0.88, 0.24], [0.88, 0.44], [0.72, 0.44], [0.72, 1.1], [0.46, 1.1], [0, 0.42], [0, 0.24], [0.5, 0.24]]);
  const n = new Leaning(set, at, 2.1);
  n.shape(four, 0.22, RED, -1.75, 0, 0, 1, 0.05).shape(letter("o"), 0.22, RED, -0.55, 0.04, 0.1, 1.12);
  // the last one went over, as on the page
  n.shape(four, 0.22, RED, 1.95, 0.06, 0.35, 1, 1.42);
};

/** A clock that stopped: nothing down here has moved since. */
const clock: Relic = (set, at) => {
  const y = at.y + 1.55;
  set.add(new THREE.TorusGeometry(1.45, 0.13, 10, 44), FRAME, { ...at, y });
  set.add(new THREE.CylinderGeometry(1.42, 1.42, 0.1, 40), PALE, { ...at, y, z: at.z - 0.06, rx: Math.PI / 2 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    set.slab(0.07, i % 3 ? 0.14 : 0.28, 0.05, 0.02, DARK, { x: at.x + Math.sin(a) * 1.2, y: y + Math.cos(a) * 1.2, z: at.z + 0.04, rz: -a });
  }
  set.slab(0.1, 0.8, 0.05, 0.04, DARK, { x: at.x + 0.3, y: y + 0.2, z: at.z + 0.08, rz: -0.98 });
  set.slab(0.07, 1.15, 0.05, 0.03, DARK, { x: at.x - 0.12, y: y - 0.5, z: at.z + 0.1, rz: 2.92 });
};

/** A picture that never loaded. */
const picture: Relic = (set, at, rnd) => {
  const p = new Leaning(set, at, 1.35, rnd.pick([-1, 1]) * rnd.range(0.1, 0.2));
  p.slab(2.5, 2, 0.14, 0.1, PALE, 0, 1).slab(2.2, 1.7, 0.05, 0.05, MUTE, 0, 1, 0.07);
  p.shape(poly([[-1, 0.2], [-0.35, 1.1], [0.05, 0.62], [0.4, 0.95], [1, 0.2]]), 0.03, DARK, 0, 0, 0.1);
  p.slab(0.36, 0.36, 0.04, 0.18, PALE, 0.55, 1.42, 0.11);
  p.shape(poly([[0.1, 1.95], [-0.1, 1.45], [0.12, 1.2], [-0.12, 0.7], [0.08, 0.05], [0.2, 0.05], [0.04, 0.72], [0.28, 1.2], [0.06, 1.46], [0.24, 1.95]]), 0.04, DARK, 0, 0, 0.12);
};

/** The loading ring: eight dashes, one of them on the floor. */
const loading: Relic = (set, at) => {
  for (let i = 0; i < 8; i++) {
    if (i === 3) continue;
    const a = (i / 8) * Math.PI * 2;
    const c = Math.round(70 + i * 9).toString(16);
    set.slab(0.26, 0.85, 0.2, 0.13, { color: `#${c}${c}${c}`, wear: 0.8 }, { x: at.x + Math.sin(a) * 1.1, y: at.y + 1.6 + Math.cos(a) * 1.1, z: at.z, rz: -a });
  }
  set.cylinder(0.05, 1.7, DARK, { x: at.x, y: at.y + 0.6, z: at.z - 0.2 });
  set.slab(0.26, 0.85, 0.2, 0.13, PALE, { x: at.x + 1.9, y: at.y + 0.13, z: at.z + 0.9, rz: 1.5 });
};

/** Something under a dust sheet. */
const covered: Relic = (set, at, rnd) => {
  const w = rnd.range(1.5, 2.1), h = rnd.range(2, 2.9);
  const s = new THREE.Shape();
  s.moveTo(-w, 0).quadraticCurveTo(-w * 0.95, h * 0.55, -w * 0.62, h * 0.9).quadraticCurveTo(-w * 0.3, h * 1.02, 0, h * 0.94).quadraticCurveTo(w * 0.35, h * 0.9, w * 0.55, h * 0.6).quadraticCurveTo(w * 0.86, h * 0.4, w, 0);
  for (let i = 0; i < 6; i++) s.quadraticCurveTo(w - (w / 3) * (i + 0.5), i % 2 ? 0.16 : 0.02, w - (w / 3) * (i + 1), 0.04);
  set.extrude(s, 1, { color: "#8a8b84", wear: 0.7 }, { ...at });
  for (const f of [-0.5, -0.05, 0.42]) set.slab(0.05, h * 0.6, 0.05, 0.02, { color: "#74756f", wear: 0.6 }, { x: at.x + f * w, y: at.y + h * 0.36, z: at.z + 0.54, rz: f * 0.22 });
};

/** Every logo before this one, put away in pigeonholes. Some are not quite asleep. */
const retired: Relic = (set, at, rnd, watchers) => {
  const cell = 1.35, cols = 3, rows = 2;
  const x0 = at.x - (cols * cell) / 2;
  set.block(x0 - 0.08, at.y, at.z - 0.55, cols * cell + 0.16, rows * cell + 0.1, 0.1, DARK);
  for (let i = 0; i <= cols; i++) set.block(x0 + i * cell - 0.05, at.y, at.z, 0.1, rows * cell + 0.1, 1.1, MUTE);
  for (let j = 0; j <= rows; j++) set.block(x0 - 0.05, at.y + j * cell, at.z, cols * cell + 0.1, 0.1, 1.15, MUTE);
  const dull = ["#5b2b28", "#4e4a46", "#6a4a34", "#3f484c", "#5a5650"];
  let awake = 0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (rnd() < 0.28) continue;
    const r = rnd.range(0.38, 0.52);
    const x = x0 + (i + 0.5) * cell + rnd.range(-0.1, 0.1), y = at.y + j * cell + 0.1 + r;
    set.add(new THREE.SphereGeometry(r, 20, 14), { color: rnd.pick(dull), wear: 1 }, { x, y, z: at.z });
    if (awake < 3 && rnd() < 0.6) {
      awake++;
      watchers.push({ x, y, z: at.z + r, r });
    }
  }
};

/** The torch from an early 404, still leaking a little light. */
const torch: Relic = (set, at) => {
  const y = at.y + 0.62;
  set.cylinder(0.36, 2.5, FRAME, { x: at.x - 0.5, y, z: at.z, rz: Math.PI / 2 - 0.05 }, 0.36, 22);
  set.cylinder(0.38, 0.85, MUTE, { x: at.x + 1.1, y: y + 0.08, z: at.z, rz: -Math.PI / 2 - 0.05 }, 0.62, 24);
  set.cylinder(0.56, 0.06, { color: "#ffdf9e", glow: 0.7, wear: 0 }, { x: at.x + 1.54, y: y + 0.1, z: at.z, rz: -Math.PI / 2 - 0.05 }, 0.56, 24);
  set.slab(0.5, 0.2, 0.12, 0.08, RED, { x: at.x - 0.2, y: y + 0.36, z: at.z + 0.1 });
};

/** The bed that looked like a pool ring. */
const ring: Relic = (set, at) => {
  const place = { x: at.x, y: at.y + 1.55, z: at.z, rx: 0.22 };
  set.add(new THREE.TorusGeometry(1.12, 0.44, 14, 40), CLAY, place);
  for (let i = 0; i < 4; i++) set.add(new THREE.TorusGeometry(1.12, 0.45, 14, 8, 0.42), RED, { ...place, rz: i * (Math.PI / 2) + 0.3 });
};

/** Speech balloons with nothing said in them. */
const balloons: Relic = (set, at, rnd) => {
  for (const [dx, dy, s] of [[-1.1, 0.75, 1], [0.7, 0.62, 0.8], [-0.2, 1.95, 0.9]]) {
    const tilt = rnd.range(-0.22, 0.22);
    const b = new Leaning(set, { x: at.x + dx, y: at.y + dy, z: at.z + dx * 0.15 }, s, tilt);
    b.slab(1.9, 1.05, 0.14, 0.42, PALE, 0, 0).shape(poly([[-0.5, -0.45], [-0.1, -0.45], [-0.62, -0.85]]), 0.1, PALE, 0, 0);
    for (const x of [-0.42, 0, 0.42]) b.slab(0.17, 0.17, 0.05, 0.085, MUTE, x, 0, 0.09);
  }
};

/** The paper plane that was to carry the messages: it came down on its nose. */
const plane: Relic = (set, at) => {
  const p = new Leaning(set, { ...at, y: at.y + 0.1 }, 2.1, -0.5);
  p.shape(poly([[0, 0], [-1.3, 1.25], [-0.42, 0.95]]), 0.03, PALE, 0.5, 0).shape(poly([[0, 0], [-0.42, 0.95], [0.1, 1.45]]), 0.03, FRAME, 0.5, 0, 0.06);
};

/** A phone wide enough to walk past, its screen long gone. */
const phone: Relic = (set, at, rnd) => {
  const p = new Leaning(set, at, 1.35, rnd.pick([-1, 1]) * 0.16);
  p.slab(1.5, 2.9, 0.18, 0.26, FRAME, 0, 1.45).slab(1.34, 2.72, 0.05, 0.2, DARK, 0, 1.45, 0.08).slab(0.42, 0.13, 0.03, 0.06, MUTE, 0, 2.62, 0.12);
  p.shape(poly([[-0.6, 0.4], [0.1, 1.3], [-0.2, 1.5], [0.62, 2.6], [0.05, 1.56], [0.3, 1.36]]), 0.02, PALE, 0, 0, 0.1);
};

/** In this order along the whole way, so nothing comes back before everything has been seen. */
const RELICS: Relic[] = [browser, cursor, torch, retired, dock, balloons, covered, picture, ring, loading, retired, clock, plane, commits, phone, lost];

/** Bobby has been here: switches he tore off long before that one, more of them the nearer he is. */
function traces({ near, section, level, floorAt, rnd }: Stage) {
  for (let x = section.fromX + rnd.range(9, 14); x < section.toX - 3; x += rnd.range(26, 34) - (x / level.width) * 14) {
    const y = floorAt(x);
    if (y === null || floorAt(x - 1.8) !== y || floorAt(x + 0.9) !== y || extrasOf(level, "room", "draft-help").some((e) => Math.abs(e.x - x) < (e.kind === "room" ? ROOM_HALF + 1 : 3.5))) continue;
    const z = -2.9;
    near.slab(0.62, 0.95, 0.09, 0.12, CLAY, { x, y: y + 0.42, z, rz: 0.16, rx: -0.22 }).slab(0.27, 0.42, 0.1, 0.05, DARK, { x, y: y + 0.42, z: z + 0.03, rz: 0.16, rx: -0.22 });
    near.cable([x, y + 0.8, z - 0.05], [x - 0.8, y + 0.05, z + 0.3], 0.12, 0.022, RED, 10).cable([x + 0.1, y + 0.8, z - 0.05], [x + 0.75, y + 0.05, z + 0.25], 0.1, 0.022, DARK, 10);
  }
}

/** Fills a section with them; `order` runs on from one section to the next. */
export function relics(stage: Stage, order: { next: number }, watchers: Watcher[]) {
  const { near, section, floorAt, rnd } = stage;
  for (let x = section.fromX + rnd.range(3, 6); x < section.toX - 3; x += rnd.range(8.5, 12)) {
    const y = floorAt(x);
    // only where there is floor under all of it
    if (x < 2 || y === null || floorAt(x - 2.4) !== y || floorAt(x + 2.4) !== y) continue;
    // the story's own things come first
    if (extrasOf(stage.level, "niche", "punch-mark", "room", "sign-four", "drawing", "sack", "screens", "models", "needle", "torch-lit", "frosted").some((e) => Math.abs(e.x - x) < (e.kind === "room" ? ROOM_HALF + 2.6 : 5))) continue;
    RELICS[order.next++ % RELICS.length](near, { x, y, z: -5.35 }, rnd, watchers);
  }
  traces(stage);
}
