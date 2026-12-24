import { ground, step, shelf, wall, type Stretch } from "./stretch";

/** The floor over the shaft, too high for a box and a jump together. */
const OVER = 3.2;

/**
 * Keys that come back up by themselves: while the bulbs on their wire last, a door stays open or a
 * wind blows. First only running, then running to be carried up, then the same wind for a box he
 * needs on the floor above; and at the end all of it in one breath.
 */
export const gusts: Stretch = {
  width: 104,
  section: { id: "gusts", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [
    ground(0, 24.6),
    ground(26.2, 40),
    ground(40, 51.6),
    wall(31, 40, 4.5),
    // the way back up to the key, and what keeps the box from ever being pushed out of reach
    shelf(40, 41.8, 1.8),
    step(41.8, 44.2, 0.5),
    shelf(43.3, 50, OVER),
    ground(51.6, 66, OVER),
    wall(60, 62, OVER + 2.4, OVER),
    ground(66, 76),
    ground(77.8, 104),
    wall(91.4, 95, 3.8),
  ],
  plates: [
    { id: "key-run", x: 7, y: 0, w: 1.4, door: "door-run", holds: 2.8 },
    { id: "key-up", x: 19.8, y: 0, w: 1.4, door: "", holds: 4 },
    { id: "key-box", x: 45.4, y: OVER, w: 1.4, door: "", holds: 5.6 },
    { id: "key-last", x: 70.4, y: 0, w: 1.4, door: "door-last", holds: 3.2 },
    { id: "key-out", x: 83.2, y: 0, w: 1.4, door: "", holds: 3.4 },
  ],
  doors: [
    { id: "door-run", x: 15.5, y: 0, w: 0.6, h: 3 },
    { id: "door-last", x: 80.6, y: 0, w: 0.6, h: 3 },
  ],
  fans: [
    { id: "fan-up", x: 29.2, y: 0, w: 1.8, h: 5.6, plate: "key-up" },
    { id: "fan-box", x: 50, y: 0, w: 1.6, h: OVER + 0.14, plate: "key-box" },
    { id: "fan-out", x: 89.6, y: 0, w: 1.8, h: 4.9, plate: "key-out" },
  ],
  boxes: [{ id: "box-gust", x: 46, y: 0, w: 1.2, h: 1.2 }],
  checkpoints: [
    { id: "gusts", x: 2, y: 0 },
    { id: "gust-up", x: 18, y: 0 },
    { id: "gust-box", x: 44.4, y: OVER },
    { id: "gust-last", x: 68, y: 0 },
    { id: "past-gusts", x: 98, y: 0 },
  ],
};
