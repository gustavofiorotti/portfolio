import { ground, step, type Stretch } from "./stretch";

/** Where the towers stand, out of sight. */
const STREET = -6;

const tower = (from: number, to: number, top: number) => step(from, to, top, STREET);

/**
 * The year of commits stood up as a city, and he goes over its roofs: a busy week is a tall tower,
 * an empty one is a hole. Where a window is still lit the roof holds; the days nobody lit give way
 * under him. One of them still goes up and down, and takes him to the highest roof of all.
 */
export const city: Stretch = {
  width: 63,
  section: { id: "city", theme: "fuse-room", camera: { height: 13, offsetY: 1.6 } },
  solids: [
    ground(0, 8),
    tower(9.7, 12.7, 1),
    tower(14.2, 17.2, 2.2),
    tower(18.7, 21.2, 3.4),
    tower(26.8, 30, 3.4),
    tower(31.6, 35, 1.6),
    tower(37, 40.4, 6),
    tower(48.6, 51.6, 2.4),
    tower(53.4, 56, 1.2),
    ground(57.6, 63),
  ],
  crumbles: [
    { id: "day-1", x: 23.1, y: 3.1, w: 1.8, h: 0.3 },
    { id: "day-2", x: 42.2, y: 4.5, w: 1.8, h: 0.3 },
    { id: "day-3", x: 45.4, y: 3.3, w: 1.8, h: 0.3 },
  ],
  lifts: [{ id: "lift-city", x: 35.1, y: 1.3, w: 1.8, h: 0.3, toX: 35.1, toY: 5.7, seconds: 3.5, rest: 1.6 }],
  checkpoints: [
    { id: "city", x: 2, y: 0 },
    { id: "city-roofs", x: 28, y: 3.4 },
    { id: "city-top", x: 38.6, y: 6 },
  ],
};
