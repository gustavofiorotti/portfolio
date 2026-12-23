import { ground, shelf, step, type Stretch } from "./stretch";

const R = 0.35;

/** Rollers: one to watch and jump, two in a row, and then one that comes from behind. */
export const rollers: Stretch = {
  width: 80,
  section: { id: "rollers", theme: "fuse-room", camera: { height: 9, offsetY: 2 } },
  solids: [
    ground(0, 20),
    // each run lies between two pipes: rollers leave one and vanish into the other
    step(4, 7, 1.2),
    step(17, 20, 1.2),
    // low enough for its rollers to vanish inside the pipe he stands on
    ground(20, 32, 0.4),
    step(32, 35, 1.6),
    ground(32, 70),
    // a rest over the second run; from it, a way back over everything
    shelf(25.4, 27.2, 1.7),
    shelf(21.4, 23.4, 3),
    shelf(17.4, 19.6, 4.3),
    // the third run
    step(41, 44, 1.2),
    step(66, 69, 1.2),
    ground(72.4, 80),
  ],
  rollers: [
    { id: "roller-1", y: 0, r: R, fromX: 18, toX: 6, speed: 3.4, every: 3.8 },
    { id: "roller-2", y: 0.4, r: R, fromX: 33, toX: 19, speed: 3.4, every: 4.6 },
    { id: "roller-3", y: 0.4, r: R, fromX: 33, toX: 19, speed: 3.4, every: 4.6, delay: 1.4 },
    { id: "roller-behind", y: 0, r: R, fromX: 42.5, toX: 67.5, speed: 8, every: 4.4 },
  ],
  veils: [{ id: "veil-back-over", x: 16.8, y: 4, w: 3.4, h: 2.2 }],
  tokens: [{ id: "t-back-over", x: 18, y: 4.9 }],
  checkpoints: [
    { id: "rollers", x: 2, y: 0 },
    { id: "rollers-two", x: 18.2, y: 1.2 },
    { id: "roller-behind", x: 38, y: 0 },
    { id: "past-rollers", x: 74, y: 0 },
  ],
};
