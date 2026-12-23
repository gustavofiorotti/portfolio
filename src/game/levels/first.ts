import type { LevelData } from "../core/types";

const DEPTH = 6;
const ground = (from: number, to: number) => ({ x: from, y: -DEPTH, w: to - from, h: DEPTH, kind: "ground" as const });

/** First slice: under the page, card depot, fuse room, Bobby's corner. One continuous stretch. */
export const FIRST_LEVEL: LevelData = {
  width: 88,
  start: { x: 1, y: 0 },
  bobby: { x: 84, y: 0 },
  solids: [
    { x: -3, y: -DEPTH, w: 1, h: 16, kind: "wall" },
    ground(-2, 15),
    { x: 8, y: 0, w: 3, h: 0.6, kind: "ledge" },
    { x: 11, y: 0, w: 4, h: 1, kind: "ledge" },
    ground(16.8, 44),
    // over the way: reached only by leaving the box under it
    { x: 31, y: 2.3, w: 2, h: 0.3, kind: "ledge" },
    { x: 36, y: 0, w: 3, h: 2.4, kind: "wall" },
    ground(46.2, 62),
    { x: 58.5, y: 0, w: 3.5, h: 2.3, kind: "wall" },
    { x: 63.5, y: 1.6, w: 1.4, h: 0.3, kind: "ledge" },
    { x: 66.2, y: 1, w: 1.4, h: 0.3, kind: "ledge" },
    ground(69, 89),
    { x: 88, y: 0, w: 1, h: 10, kind: "wall" },
  ],
  hazards: [
    { id: "pit-1", kind: "pit", x: 15, y: -DEPTH, w: 1.8, h: 2 },
    { id: "pit-2", kind: "pit", x: 44, y: -DEPTH, w: 2.2, h: 2 },
    { id: "pit-3", kind: "pit", x: 62, y: -DEPTH, w: 7, h: 2 },
    { id: "sparks-1", kind: "sparks", x: 72, y: 0, w: 1.2, h: 2.4, period: 2.4, onFor: 1.2 },
  ],
  boxes: [
    { id: "box-1", x: 28, y: 0, w: 1.2, h: 1.2 },
    { id: "box-2", x: 54.5, y: 0, w: 1.2, h: 1.2 },
  ],
  crumbles: [],
  doors: [],
  plates: [],
  rollers: [],
  chases: [],
  fans: [],
  lifts: [],
  switches: [],
  phantoms: [],
  veils: [],
  tokens: [
    { id: "t1", x: 9.5, y: 1.4 },
    { id: "t2", x: 15.9, y: 2.4 },
    { id: "t3", x: 32, y: 3.1 },
    { id: "t4", x: 37.5, y: 3 },
    { id: "t5", x: 66.9, y: 1.9 },
    { id: "t6", x: 75, y: 0.5 },
  ],
  checkpoints: [
    { id: "start", x: 1, y: 0 },
    { id: "edge-1", x: 12.5, y: 1 },
    { id: "depot", x: 24, y: 0 },
    { id: "edge-2", x: 41.5, y: 0 },
    { id: "fuses", x: 52, y: 0 },
    { id: "edge-3", x: 60, y: 2.3 },
    { id: "sparks", x: 70, y: 0 },
    { id: "bobby", x: 76, y: 0 },
  ],
  sections: [
    { id: "under-page", fromX: 0, toX: 24, theme: "under-page", camera: { height: 8, offsetY: 1.8 } },
    { id: "card-depot", fromX: 24, toX: 52, theme: "card-depot", camera: { height: 9, offsetY: 2.2 } },
    { id: "fuse-room", fromX: 52, toX: 76, theme: "fuse-room", camera: { height: 9, offsetY: 2 } },
    { id: "bobby-corner", fromX: 76, toX: 88, theme: "bobby-corner", camera: { height: 6.5, offsetY: 1.4 } },
  ],
};
