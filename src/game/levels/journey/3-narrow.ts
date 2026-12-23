import { ground, shelf, step, wall, type Stretch } from "./stretch";

const card = (id: string, x: number, w: number, top = 0) => ({ id, x, y: top - 0.3, w, h: 0.3 });

/** Cards that give way: over a dip, in a row, going up, and one where falling is the way on. */
export const narrow: Stretch = {
  width: 94,
  section: { id: "narrow", theme: "card-depot", camera: { height: 9.5, offsetY: 1.8 } },
  solids: [
    ground(0, 5),
    ground(5, 10, -1.2),
    ground(10, 14),
    ground(23.8, 30),
    // up and over
    shelf(37.2, 39.6, 3),
    shelf(46.2, 48.6, 3),
    ground(45, 56),
    // no way over this wall: only through the floor
    ground(56, 68, -3),
    shelf(58.2, 64, 0),
    wall(58.2, 61, 3.4),
    step(65, 67, -1.9, -3),
    step(67, 68, -0.8, -3),
    ground(68, 76),
    // under the second card of the last row there is somewhere to land
    shelf(77.4, 82, -2.6),
    shelf(83.2, 85.2, -1.4),
    ground(86, 94),
  ],
  crumbles: [
    card("card-safe-1", 5.3, 2),
    card("card-safe-2", 7.7, 2),
    card("card-1", 15.2, 1.8),
    card("card-2", 18.2, 1.8, 0.4),
    card("card-3", 21.2, 1.6),
    card("card-up-1", 31.4, 1.8, 1),
    card("card-up-2", 34.3, 1.8, 2),
    card("card-top", 41.4, 1.4, 3.3),
    card("card-top-2", 43.8, 1.4, 2.8),
    card("card-plug", 56, 2.2),
    card("card-last-1", 77.4, 1.8),
    card("card-last-2", 80.2, 1.8, 0.3),
    card("card-last-3", 83.2, 1.6, 0.5),
  ],
  veils: [{ id: "veil-under-card", x: 76.2, y: -4, w: 6, h: 3 }],
  tokens: [{ id: "t-under-card", x: 77.9, y: -2.1 }],
  checkpoints: [
    { id: "narrow", x: 1.5, y: 0 },
    { id: "cards", x: 11.2, y: 0 },
    { id: "cards-up", x: 27, y: 0 },
    { id: "plug", x: 51, y: 0 },
    { id: "cards-last", x: 71, y: 0 },
    { id: "past-cards", x: 88, y: 0 },
  ],
};
