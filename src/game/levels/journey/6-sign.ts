import { ground, step, type Stretch } from "./stretch";

/** The last of the way through the switches: a door that waits for the sign of the lost page to be whole. */
export const sign: Stretch = {
  width: 33,
  section: { id: "sign", theme: "fuse-room", camera: { height: 8, offsetY: 1.5 } },
  solids: [
    ground(0, 33),
    // stops the 0 right on the plate, between its two 4s
    step(10.7, 11.2, 0.3),
    step(17, 24.6, 1.2),
    // keeps room for him behind it
    step(23.4, 23.8, 1.5, 1.2),
  ],
  boxes: [{ id: "box-zero", x: 20, y: 1.2, w: 1.15, h: 1.3, look: "zero" }],
  plates: [{ id: "plate-sign", x: 11.25, y: 0, w: 1.3, door: "door-sign" }],
  doors: [{ id: "door-sign", x: 28.4, y: 0, w: 0.6, h: 4.4 }],
  checkpoints: [{ id: "sign", x: 3, y: 0 }],
};
