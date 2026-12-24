import { ground, shelf, step, type Stretch } from "./stretch";

/** Where the way goes out, under where it came in. */
const BOTTOM = -9;
const MIDDLE = -4.5;

/**
 * The way turns again, this time down: right on the top floor, back on the one below, and right once
 * more on the last, under everything he has just walked. A box makes the same trip with him, because
 * the door at the end needs its weight. Falling only takes him down sooner, and warm air takes him up.
 */
export const descent: Stretch = {
  width: 60,
  rise: BOTTOM,
  section: { id: "descent", theme: "fuse-room", camera: { height: 15, offsetY: 2.4 } },
  solids: [
    shelf(0, 36, 0),
    { x: 0, y: BOTTOM, w: 2, h: 8.7, kind: "wall" },
    { x: 46, y: MIDDLE - 0.3, w: 2, h: 15, kind: "wall" },
    shelf(28, 46, MIDDLE),
    shelf(6, 19, MIDDLE),
    ground(0, 60, BOTTOM),
    // keeps room for him behind the box
    step(3.4, 3.8, BOTTOM + 0.3, BOTTOM),
    // stops the box right on the plate
    step(27.4, 28.2, BOTTOM + 0.5, BOTTOM),
  ],
  hazards: [
    { id: "low-descent", kind: "sparks", x: 10, y: 0, w: 0.9, h: 0.5 },
    { id: "curtain-descent", kind: "sparks", x: 18, y: 0, w: 1, h: 3, period: 3, onFor: 1.6 },
    { id: "low-descent-2", kind: "sparks", x: 29, y: 0, w: 0.9, h: 0.5 },
    { id: "low-descent-3", kind: "sparks", x: 34, y: BOTTOM, w: 0.9, h: 0.5 },
  ],
  crumbles: [
    { id: "descent-card-1", x: 24.4, y: MIDDLE - 0.3, w: 1.8, h: 0.3 },
    // nobody gets to the box over it: it gives way at a touch, and he has to come up behind the box
    { id: "descent-glass", x: 20.8, y: MIDDLE - 0.3, w: 1.8, h: 0.3, look: "glass", brittle: true },
  ],
  fans: [{ id: "fan-descent", x: 2, y: BOTTOM, w: 1.4, h: 8, period: 5, onFor: 2.4 }],
  boxes: [{ id: "box-descent", x: 14, y: MIDDLE, w: 1.2, h: 1.2 }],
  plates: [{ id: "plate-descent", x: 26, y: BOTTOM, w: 1.4, door: "door-descent" }],
  doors: [{ id: "door-descent", x: 44.4, y: BOTTOM, w: 0.6, h: 4.2, sinks: true }],
  checkpoints: [
    { id: "descent", x: 2, y: 0 },
    { id: "descent-back", x: 41, y: MIDDLE, facing: -1 },
    { id: "descent-box", x: 18, y: MIDDLE, facing: -1 },
    { id: "descent-out", x: 49, y: BOTTOM },
  ],
};
