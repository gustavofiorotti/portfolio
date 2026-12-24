import { ground, shelf, wall, type Stretch } from "./stretch";

/** The upper floor. */
const UP = 5;

/**
 * One box from beginning to end. It rides the lift with him, holds him up to a switch too high for
 * a jump, crosses the bridge that switch brings, and is left under the last wall. Dropped anywhere,
 * it goes back to where it was, and the lift is always there to go and get it.
 */
export const hoist: Stretch = {
  width: 78,
  section: { id: "hoist", theme: "card-depot", camera: { height: 13, offsetY: 2.6 } },
  solids: [
    ground(0, 14),
    ground(18, 30, UP),
    shelf(34.4, 44, UP),
    // goes back under the upper floor, so there is room behind what falls from it
    ground(36, 78),
    wall(57, 60, 2.4),
  ],
  lifts: [{ id: "lift-hoist", x: 14.05, y: -0.3, w: 3.9, h: 0.3, toX: 14.05, toY: UP - 0.3, seconds: 3.4, rest: 2.8 }],
  // for who came down without the box: back up, but never as far as the wall
  fans: [{ id: "fan-hoist", x: 45.3, y: 0, w: 1.8, h: 6.8, period: 7, onFor: 2.6 }],
  switches: [{ id: "switch-hoist", circuit: "hoist", x: 25, y: UP + 3.2, w: 0.4, h: 0.8 }],
  phantoms: [{ id: "ph-hoist", circuit: "hoist", when: true, x: 30, y: UP - 0.3, w: 4.4, h: 0.3 }],
  boxes: [{ id: "box-hoist", x: 7, y: 0, w: 1.2, h: 1.2 }],
  checkpoints: [
    { id: "hoist", x: 2, y: 0 },
    { id: "past-hoist", x: 62, y: 0 },
  ],
};
