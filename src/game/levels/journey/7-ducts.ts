import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** Warm air and lifts: up over a wall, across a hole, past the stop, and one lift that has to be sent. */
export const ducts: Stretch = {
  width: 122,
  section: { id: "ducts", theme: "fuse-room", camera: { height: 11, offsetY: 2.6 } },
  solids: [
    // 1. the wind does the climbing
    ground(0, 22),
    wall(11, 14, 3.6),
    step(14, 16, 1.8),
    // 2. two columns over a hole, the second one breathing
    ground(35, 44),
    // 3. a lift that goes further than he needs
    shelf(47.6, 52, 4.5),
    shelf(48, 51.4, 7.4),
    shelf(42.6, 46.4, 16.2),
    ground(52, 84),
    step(52, 54, 3),
    step(54, 56, 1.6),
    step(56, 57.5, 0.6),
    // 4. a box sends the lift, and he has to run for it
    step(67.6, 68.6, 0.5),
    wall(76, 79, 4.2),
    step(79, 81, 2.8),
    step(81, 83, 1.4),
    // 5. a deep hole that breathes: it gives back who falls in, and a passage goes back from there
    ground(70, 91.6, -11),
    wall(70, 71, -6, -11),
    wall(90.6, 91.6, -6, -11),
    shelf(84, 86, 0),
    ground(90.6, 98),
    // 6. all of it, over nothing
    ground(114, 122),
  ],
  // the last of it is glass, and already cracked: over it, but not on it
  crumbles: [{ id: "glass-breath", x: 86, y: -0.3, w: 2, h: 0.3, look: "glass" }],
  hazards: [
    { id: "low-breath", kind: "sparks", x: 82, y: -11, w: 0.9, h: 0.5 },
    { id: "curtain-breath", kind: "sparks", x: 76, y: -11, w: 1, h: 5, period: 3, onFor: 1.6 },
  ],
  fans: [
    { id: "fan-past", x: 48.8, y: 7.4, w: 2.6, h: 9.6 },
    { id: "fan-wall", x: 8.2, y: 0, w: 2.4, h: 4.6 },
    { id: "fan-hole-1", x: 24, y: -4, w: 3, h: 6.4 },
    { id: "fan-hole-2", x: 28.6, y: -4, w: 5, h: 6.8, period: 3.6, onFor: 2.4 },
    { id: "fan-breath", x: 88, y: -11, w: 2.6, h: 12.6, period: 5.6, onFor: 3 },
    { id: "fan-last", x: 107.8, y: -4, w: 5, h: 6.8 },
  ],
  lifts: [
    { id: "lift-past", x: 44.1, y: -0.3, w: 2.5, h: 0.3, toX: 44.1, toY: 7.1, seconds: 5, rest: 1.4 },
    { id: "lift-sent", x: 71, y: -0.3, w: 4.2, h: 0.3, toX: 71, toY: 3.9, seconds: 8, plate: "plate-lift" },
    { id: "lift-across", x: 98.1, y: -0.3, w: 2.6, h: 0.3, toX: 104, toY: -0.3, seconds: 2.6, rest: 1 },
  ],
  plates: [{ id: "plate-lift", x: 66.2, y: 0, w: 1.4, door: "" }],
  boxes: [{ id: "box-lift", x: 62, y: 0, w: 1.2, h: 1.2 }],
  veils: [
    { id: "veil-past", x: 47.6, y: 7, w: 4.2, h: 10.4 },
  ],
  tokens: [
    { id: "t-past-stop", x: 43.2, y: 16.7 },
    { id: "t-breath", x: 72, y: -10.5 },
  ],
  checkpoints: [
    { id: "ducts", x: 2, y: 0 },
    { id: "columns", x: 18.4, y: 0 },
    { id: "lift", x: 38, y: 0 },
    { id: "lift-sent", x: 59.4, y: 0 },
    { id: "breath", x: 92.6, y: 0 },
    { id: "past-ducts", x: 116, y: 0 },
  ],
};
