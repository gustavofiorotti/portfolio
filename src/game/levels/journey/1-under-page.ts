import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** Walk, climb, fall somewhere harmless, only then a hole that counts, and at the end a box that makes a step. */
export const underPage: Stretch = {
  width: 88,
  lead: 20,
  section: { id: "under-page", theme: "under-page", camera: { height: 9, offsetY: 2 } },
  solids: [
    // behind the start, far out of sight: only for who tries the other way first
    wall(-20, -19, 14, -6),
    ground(-19, -12),
    step(-19, -16.6, 2.4),
    step(-16.6, -14.6, 1.2),
    ground(-9.6, 21),
    step(2, 4, 1.2),
    shelf(-1.6, 0.8, 2.4),
    step(13, 16, 0.6),
    step(16, 19, 1.2),
    // a dip: missing the jump only costs the climb back, and shows the way under the floor
    ground(21, 28, -1.3),
    shelf(23.4, 28, 0),
    ground(28, 32),
    ground(34.2, 38.5),
    ground(40.9, 43.1),
    ground(45.5, 67.6),
    ground(69, 80),
    // up a pile of paper, a leap at the top, and back down
    step(49, 52, 0.9),
    step(52, 55, 2),
    step(55, 57, 3),
    shelf(59.4, 62, 2.4),
    // from the top of the pile, up on an old lift behind a hanging page, and back over the way he came
    shelf(51.6, 53.8, 4.15),
    shelf(43.6, 45.8, 10.4),
    shelf(32, 35.8, 10.4),
    // a passage so low that only a short jump fits, with a hole in it
    { x: 65.5, y: 1.6, w: 6, h: 2.4, kind: "wall" },
    // his first box: down in the dip it is the step without which nobody gets up the pile beyond. The pile
    // ends well before the depot, so a box from there that ends up against it is still sent back
    ground(80, 83.6, -1.2),
    ground(83.6, 88),
    step(83.6, 85.4, 1),
  ],
  boxes: [{ id: "box-first", x: 76.5, y: 0, w: 1.2, h: 1.2 }],
  lifts: [{ id: "lift-pile", x: 47.9, y: 4.4, w: 2.4, h: 0.3, toX: 47.9, toY: 10.1, seconds: 4, rest: 1.6 }],
  crumbles: [{ id: "card-over-way", x: 38.4, y: 10.1, w: 2.6, h: 0.3 }],
  veils: [{ id: "veil-pile", x: 47.4, y: 3.8, w: 6.6, h: 7.6 }],
  tokens: [
    { id: "t-other-way", x: -18, y: 2.9 },
    { id: "t-over-pile", x: 33, y: 10.9 },
  ],
  checkpoints: [
    { id: "start", x: 8, y: 0 },
    { id: "first-pit", x: 29, y: 0 },
    { id: "islands", x: 36, y: 0 },
    { id: "pile", x: 46.8, y: 0 },
    { id: "low-roof", x: 64, y: 0 },
    { id: "past-low-roof", x: 73, y: 0 },
  ],
};
