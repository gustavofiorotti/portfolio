import { ground, shelf, step, type Stretch } from "./stretch";

/** Rollers come out of one step and vanish into another; the first can be watched from above. */
export const rollers: Stretch = {
  width: 38,
  section: { id: "rollers", theme: "fuse-room", camera: { height: 9, offsetY: 2 } },
  solids: [
    ground(0, 19),
    step(3, 6, 1.2),
    step(16, 19, 1.2),
    ground(19, 30, 0.6),
    // the only rest of the second run, and what makes jumping under it a bad idea
    shelf(24.6, 26.2, 1.9),
    ground(30, 38),
    step(30, 33, 1.8),
  ],
  rollers: [
    { id: "roller-1", y: 0, r: 0.35, fromX: 17, toX: 5, speed: 3.4, every: 3.6 },
    { id: "roller-2", y: 0.6, r: 0.35, fromX: 31, toX: 18, speed: 3.4, every: 4 },
    { id: "roller-3", y: 0.6, r: 0.35, fromX: 31, toX: 18, speed: 3.4, every: 4, delay: 1.3 },
  ],
  tokens: [
    { id: "t-roller", x: 11, y: 1.8 },
    { id: "t-rest", x: 25.4, y: 2.5 },
  ],
  checkpoints: [
    { id: "rollers", x: 4.2, y: 1.2 },
    { id: "rollers-2", x: 17.2, y: 1.2 },
    { id: "past-rollers", x: 35, y: 0 },
  ],
};
