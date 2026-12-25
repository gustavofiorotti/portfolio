import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** Where the way comes out, over where it came in. */
const TOP = 17;

/**
 * The way turns. It ends at a wall with a well before it; the air at the bottom of the well blows him
 * up one floor, and from there he goes back, right to left and climbing, over where he had walked.
 * At the far left a lift takes him to the last floor, and he sees from above all he has climbed.
 * Falling never kills here: it only gives him back to a lower floor.
 */
export const well: Stretch = {
  width: 72,
  rise: TOP,
  section: { id: "well", theme: "fuse-room", camera: { height: 14, offsetY: 2.8 } },
  solids: [
    // the way in
    ground(0, 46),
    step(14, 17, 1),
    step(17, 19, 2),
    step(30, 33, 1.2),
    // the well, and a passage at its bottom that nothing asks him to take
    ground(46, 72, -4),
    { x: 50, y: -2.4, w: 3, h: TOP - 0.5 + 2.4, kind: "wall" },
    shelf(53, 70, -2.1),
    wall(70, 72, TOP - 0.5, -4),
    // back, right to left, climbing
    shelf(38.4, 46, 6.5),
    shelf(29.4, 36, 7.5),
    shelf(9, 21.4, 9.6),
    // a lip, so the box never leaves the floor on the right
    { x: 19.4, y: 9.6, w: 0.4, h: 0.25, kind: "ledge" },
    { x: 9, y: 9.6, w: 3, h: 2.6, kind: "wall" },
    shelf(2, 9, 12.2),
    // the outer wall, over the way in
    { x: 0, y: 5, w: 2, h: 20, kind: "wall" },
    // left to right again, over everything
    shelf(5.4, 14, TOP),
    shelf(16.4, 25, TOP),
    shelf(27.4, 72, TOP),
  ],
  crumbles: [
    { id: "well-card-1", x: 26, y: 8.1, w: 1.8, h: 0.3 },
    { id: "well-card-2", x: 23, y: 8.9, w: 1.6, h: 0.3 },
  ],
  boxes: [{ id: "box-left", x: 16.4, y: 9.6, w: 1.2, h: 1.2 }],
  fans: [{ id: "fan-well", x: 46, y: -4, w: 4, h: 12.4, period: 5.5, onFor: 3 }],
  lifts: [{ id: "lift-well", x: 2.6, y: 11.9, w: 2.4, h: 0.3, toX: 2.6, toY: TOP - 0.3, seconds: 3.4, plate: "key-lift" }],
  // a clock on this one too: it goes up as soon as he steps on the key, and does not wait up there
  plates: [{ id: "key-lift", x: 7.3, y: 12.2, w: 1.3, door: "", holds: 4.8 }],
  tokens: [{ id: "t-well", x: 68.6, y: -3.5 }],
  checkpoints: [
    { id: "well-in", x: 3, y: 0 },
    { id: "well", x: 38, y: 0 },
    { id: "well-back", x: 41, y: 6.5, facing: -1 },
    { id: "well-box", x: 20.3, y: 9.6, facing: -1 },
    { id: "well-lift", x: 6.6, y: 12.2, facing: -1 },
    { id: "well-over", x: 8, y: TOP },
    { id: "well-out", x: 44, y: TOP },
  ],
};
