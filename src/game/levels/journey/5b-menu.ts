import type { Morph } from "../../core/types";
import { ground, wall, type Stretch } from "./stretch";

const BAR = 0.3;
/** Right-aligned, each one shorter than the one below: the menu of the page is also a stair. */
const BARS = [[0, 4.4, 1.25], [1.5, 2.9, 2.4], [3, 1.4, 3.55]] as const;

/** ≡ standing on `floor`, with its left end at `x`. */
export const menuBars = (x: number, floor = 0) => BARS.map(([dx, w, top]) => ({ x: x + dx, y: floor + top - BAR, w, h: BAR }));
/** The crossing of the ×: all of it that is in the way. */
export const crossing = (x: number, floor = 0) => ({ x: x + 1.65, y: floor + 2.1, w: 1.1, h: BAR });

/** × until his head meets its crossing; then ≡, for as long as it takes to climb it. */
const opens = (id: string, x: number, holds: number): Morph => {
  const [low, middle, high] = menuBars(x);
  return { id, look: "menu", by: "head", holds, parts: [{ off: null, on: low }, { off: crossing(x), on: middle }, { off: null, on: high }] };
};

/** The icons of the page, as big as rooms, and no switch for them: it is his own head that opens this one. */
export const menu: Stretch = {
  width: 34,
  section: { id: "menu", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [ground(0, 34), wall(14, 20, 4.4)],
  morphs: [opens("menu-first", 8.8, 7)],
  checkpoints: [{ id: "menu-first", x: 3, y: 0 }],
};
