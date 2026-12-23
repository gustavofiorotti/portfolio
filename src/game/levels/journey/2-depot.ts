import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** The box, twice: something to stand on, then something heavy enough to hold a door open. */
export const depot: Stretch = {
  width: 54,
  section: { id: "card-depot", theme: "card-depot", camera: { height: 9, offsetY: 2.2 } },
  solids: [
    ground(0, 25),
    // out of reach, unless the box is taken back the way he came
    shelf(3, 5.4, 2.5),
    wall(17, 20, 2.4),
    // from the top of the wall, a way over the way
    shelf(21.6, 23.4, 3.6),
    shelf(25.6, 28.4, 4.4),
    ground(27.4, 54),
    // stops the box right on the plate: it can never be pushed past it
    step(37.8, 39, 0.5),
  ],
  boxes: [
    { id: "box-step", x: 10, y: 0, w: 1.2, h: 1.2 },
    { id: "box-weight", x: 33, y: 0, w: 1.2, h: 1.2 },
  ],
  plates: [{ id: "plate-depot", x: 36.4, y: 0, w: 1.4, door: "door-depot" }],
  doors: [{ id: "door-depot", x: 43, y: 0, w: 0.6, h: 3 }],
  tokens: [
    { id: "t-box-back", x: 3.6, y: 3 },
    { id: "t-over-way", x: 27.8, y: 4.9 },
  ],
  checkpoints: [
    { id: "depot", x: 1.5, y: 0 },
    { id: "past-wall", x: 21.4, y: 0 },
    { id: "weight", x: 30.5, y: 0 },
    { id: "past-door", x: 46, y: 0 },
  ],
};
