import { ground, shelf, step, type Stretch } from "./stretch";

const R = 0.35;

/** Rollers: one to watch and jump, two in a row, and then one that comes from behind. */
export const rollers: Stretch = {
  width: 80,
  section: { id: "rollers", theme: "fuse-room", camera: { height: 14, offsetY: 2.6 } },
  solids: [
    ground(0, 20),
    // each run lies between two pipes: rollers leave one and vanish into the other
    step(4, 7, 1.2),
    step(17, 20, 1.2),
    // low enough for its rollers to vanish inside the pipe he stands on
    ground(20, 32, 0.4),
    step(32, 35, 1.6),
    ground(32, 70),
    // back and up from the pipe, who likes it better goes on over the rollers: high enough for
    // who stays below to jump them
    shelf(14.8, 16.4, 2.4),
    shelf(18, 20.6, 3.6),
    shelf(23, 25.2, 4),
    shelf(27.6, 30, 4.2),
    shelf(32.2, 36.4, 4.2),
    shelf(38.6, 41, 4.2),
    // the third run
    step(41, 44, 1.2),
    step(66, 69, 1.2),
    ground(72.4, 80),
  ],
  rollers: [
    { id: "roller-1", y: 0, r: R, fromX: 18, toX: 6, speed: 3.4, every: 3.8 },
    { id: "roller-2", y: 0.4, r: R, fromX: 33, toX: 19, speed: 3.4, every: 4.6 },
    { id: "roller-3", y: 0.4, r: R, fromX: 33, toX: 19, speed: 3.4, every: 4.6, delay: 2.2 },
    { id: "roller-behind", y: 0, r: R, fromX: 42.5, toX: 67.5, speed: 9, every: 4.4, trip: 52 },
  ],
  checkpoints: [
    { id: "rollers", x: 2, y: 0 },
    { id: "rollers-two", x: 18.2, y: 1.2 },
    { id: "roller-behind", x: 38, y: 0 },
    { id: "past-rollers", x: 74, y: 0 },
  ],
};
