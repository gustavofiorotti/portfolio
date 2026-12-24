import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** The floor over the shaft, too high for a box and a jump together. */
const OVER = 3.2;

/** The wind of a key again, and this time it is not for him: it brings up a box he needs on the floor above. */
export const heave: Stretch = {
  width: 40,
  section: { id: "heave", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [
    ground(0, 17.6),
    // the way up to the key, and what keeps the box from ever being pushed out of reach
    step(4.4, 6, 0.9),
    step(6, 7.8, 1.8),
    step(7.8, 10.2, 0.5),
    shelf(9.3, 16, OVER),
    ground(17.6, 32, OVER),
    wall(26, 28, OVER + 2.4, OVER),
    ground(32, 40),
  ],
  plates: [{ id: "key-box", x: 11.4, y: OVER, w: 1.4, door: "", holds: 5.6 }],
  fans: [{ id: "fan-box", x: 16, y: 0, w: 1.6, h: OVER + 0.14, plate: "key-box" }],
  boxes: [{ id: "box-gust", x: 12, y: 0, w: 1.2, h: 1.2 }],
  checkpoints: [
    { id: "gust-box", x: 2.5, y: 0 },
    { id: "past-heave", x: 36, y: 0 },
  ],
};
