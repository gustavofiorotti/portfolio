import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** Walk, climb, fall somewhere harmless, and only then a hole that counts. */
export const underPage: Stretch = {
  width: 52,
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
    ground(45.5, 52),
  ],
  tokens: [
    { id: "t-other-way", x: -0.8, y: 2.9 },
    { id: "t-under-floor", x: 27.2, y: -0.8 },
  ],
  checkpoints: [
    { id: "start", x: 8, y: 0 },
    { id: "first-pit", x: 29, y: 0 },
    { id: "islands", x: 36, y: 0 },
  ],
};
