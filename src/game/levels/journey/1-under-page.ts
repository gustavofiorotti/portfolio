import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** Walk, climb, fall somewhere harmless, and only then a hole that counts. */
export const underPage: Stretch = {
  width: 88,
  section: { id: "under-page", theme: "under-page", camera: { height: 8, offsetY: 1.8 } },
  solids: [
    wall(-3, -2, 10, -6),
    ground(-2, 21),
    // behind the start: only for who tries the other way first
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
    // a passage so low that only a short jump fits, with a hole in it
    { x: 65.5, y: 1.6, w: 6, h: 2.4, kind: "wall" },
    // his first box: nothing needs it yet, but it makes a fine filling for a dip
    ground(80, 83, -1.2),
    ground(83, 88),
  ],
  boxes: [{ id: "box-first", x: 76.5, y: 0, w: 1.2, h: 1.2 }],
  veils: [
    { id: "veil-other-way", x: -2, y: 1.6, w: 3.2, h: 2.4 },
    { id: "veil-under-floor", x: 23.6, y: -1.4, w: 4.6, h: 1.5 },
  ],
  tokens: [
    { id: "t-other-way", x: -0.8, y: 2.9 },
    { id: "t-under-floor", x: 27.2, y: -0.8 },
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
