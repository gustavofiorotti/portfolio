import { ground, shelf, step, wall, type Stretch } from "./stretch";

const SIZE = { w: 1.2, h: 1.2 };

/** Four boxes' worth of ideas: a step, a drop, a pair that needs each other, a weight. */
export const depot: Stretch = {
  width: 106,
  section: { id: "card-depot", theme: "card-depot", camera: { height: 9, offsetY: 2.2 } },
  solids: [
    ground(0, 25),
    // out of reach, unless the box is taken back the way he came
    shelf(3, 5.4, 2.5),
    wall(17, 20, 2.4),
    // from the top of the wall, a way over the way
    shelf(21.6, 23.4, 3.6),
    shelf(25.6, 28.4, 4.4),

    // the box waits on a shelf: it has to be dropped, then pushed from where it was above
    ground(27.4, 52),
    step(30.5, 32.5, 1),
    step(32.5, 34, 2),
    shelf(34, 40, 2.9),
    // a lip above, so the box only leaves the shelf on the right side; and one below, so that it
    // always leaves him room to get behind it
    { x: 34, y: 2.9, w: 0.4, h: 0.25, kind: "ledge" },
    step(35.4, 36, 0.5),
    wall(45, 48, 2.4),

    // one box fills the dip so the other can cross it
    ground(54.4, 67),
    ground(67, 68.25, -1.2),
    ground(68.25, 79),
    wall(71.5, 74.5, 2.4),

    ground(81.4, 106),
    // stops the box right on the plate: it can never be pushed past it
    step(91.8, 93, 0.5),
  ],
  boxes: [
    { id: "box-step", x: 10, y: 0, ...SIZE },
    { id: "box-shelf", x: 36.6, y: 2.9, ...SIZE },
    { id: "box-crosser", x: 60.5, y: 0, ...SIZE },
    { id: "box-filler", x: 63.5, y: 0, ...SIZE },
    { id: "box-weight", x: 87, y: 0, ...SIZE },
  ],
  plates: [{ id: "plate-depot", x: 90.4, y: 0, w: 1.4, door: "door-depot" }],
  doors: [{ id: "door-depot", x: 97, y: 0, w: 0.6, h: 3 }],
  veils: [
    { id: "veil-box-back", x: 2.6, y: 2.2, w: 3.2, h: 2.2 },
    { id: "veil-over-way", x: 25.2, y: 4.1, w: 3.6, h: 2.2 },
  ],
  tokens: [
    { id: "t-box-back", x: 3.6, y: 3 },
    { id: "t-over-way", x: 27.8, y: 4.9 },
  ],
  checkpoints: [
    { id: "depot", x: 1.5, y: 0 },
    { id: "past-wall", x: 21.4, y: 0 },
    { id: "shelf-box", x: 28.9, y: 0 },
    { id: "past-shelf-box", x: 49.5, y: 0 },
    { id: "pair", x: 56, y: 0 },
    { id: "past-pair", x: 76, y: 0 },
    { id: "weight", x: 83.6, y: 0 },
    { id: "past-door", x: 99.5, y: 0 },
  ],
};
