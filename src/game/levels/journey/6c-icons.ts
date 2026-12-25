import type { Morph } from "../../core/types";
import { crossing, menuBars } from "./5b-menu";
import { ground, wall, type Stretch } from "./stretch";

const BAR = 0.3;
const PIECE = 1.1;

/** + lying over a hole; under his weight it becomes ✓, and its long arm is the way up. */
const checks = (id: string, x: number): Morph => {
  const at = (i: number, top: number) => ({ x: x + i * PIECE, y: top - BAR, w: PIECE, h: BAR });
  return {
    id, look: "plus", by: "feet", holds: 1.4, delay: 0.45, stays: true,
    parts: [{ off: at(0, 0), on: at(0, 0.5) }, { off: at(1, 0), on: at(1, 0) }, { off: at(2, 0), on: at(2, 0.9) }, { off: null, on: at(3, 1.8) }, { off: null, on: at(4, 2.7) }],
  };
};

/** ≡ that does not wait: once he sets foot on it, it is about to close into an ×. */
const closes = (id: string, x: number): Morph => {
  const [low, middle, high] = menuBars(x);
  return { id, look: "menu", by: "feet", holds: 1.8, delay: 2.1, parts: [{ off: low, on: null }, { off: middle, on: crossing(x) }, { off: high, on: null }] };
};

/** The same icons, now under his feet: one that helps when he steps on it, and one that will not stay. */
export const icons: Stretch = {
  width: 40,
  section: { id: "icons", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [ground(0, 7), ground(14.8, 40), wall(14.8, 18.6, 4), wall(27, 31, 4.4)],
  morphs: [checks("plus", 8.1), closes("menu-shuts", 21.9)],
  checkpoints: [
    { id: "plus", x: 2.5, y: 0 },
    { id: "menu-shuts", x: 19.8, y: 0 },
  ],
};
