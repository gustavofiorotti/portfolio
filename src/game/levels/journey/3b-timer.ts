import { ground, type Stretch } from "./stretch";

/** The first key that comes back up by itself: the door stays open only while the bulbs on its wire last. */
export const timer: Stretch = {
  width: 22,
  section: { id: "timer", theme: "card-depot", camera: { height: 9, offsetY: 1.9 } },
  solids: [ground(0, 22)],
  plates: [{ id: "key-run", x: 7, y: 0, w: 1.4, door: "door-run", holds: 2.8 }],
  doors: [{ id: "door-run", x: 15.5, y: 0, w: 0.6, h: 3 }],
  checkpoints: [{ id: "timer", x: 2, y: 0 }],
};
