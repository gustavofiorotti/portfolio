import type { Hazard } from "../../core/types";
import { ground, step, wall, type Stretch } from "./stretch";

const low = (id: string, x: number, pulse?: Pick<Hazard, "period" | "onFor">): Hazard => ({ id, kind: "sparks", x, y: 0, w: 0.9, h: 0.5, ...pulse });
const curtain = (id: string, x: number, period: number, onFor: number, phase = 0): Hazard => ({ id, kind: "sparks", x, y: 0, w: 1, h: 3, period, onFor, phase });

/**
 * Low sparks are jumped, curtains are waited for. Then a box goes through a curtain to become a
 * stone to cross on, and another must not be left on the plate, as the depot taught.
 */
export const fuses: Stretch = {
  width: 92,
  section: { id: "fuse-room", theme: "fuse-room", camera: { height: 13, offsetY: 2.4 } },
  solids: [
    ground(0, 49),
    ground(49, 52.5, -1.2),
    ground(52.5, 58),
    step(52.5, 55, 1.2),
    ground(60.4, 80),
    ground(82, 92),
    // the wall is hollow at its foot, on this side only, and so is the floor under it: far below,
    // a passage goes back under the way
    ground(62, 83, -11),
    wall(62, 63, -6, -11),
    wall(82, 83, -6, -11),
    { x: 80, y: 1.1, w: 2, h: 1.3, kind: "wall" },
    wall(82, 83, 2.4),
  ],
  hazards: [
    low("low-1", 6, { period: 2.4, onFor: 1.2 }),
    low("low-2", 11),
    low("low-3", 15),
    curtain("curtain-1", 21, 3, 1.7),
    low("low-4", 28),
    curtain("curtain-2", 31, 2.8, 1.5),
    curtain("curtain-3", 35, 2.8, 1.5, 1.4),
    curtain("curtain-box", 44.5, 3.4, 1.6),
    { ...low("low-under", 75), y: -11 },
    { ...curtain("curtain-under", 69.5, 3, 1.6), y: -11, h: 5 },
    { id: "trench", kind: "sparks", x: 49, y: -1.2, w: 3.5, h: 0.5 },
  ],
  fans: [{ id: "fan-hollow", x: 80, y: -11, w: 2, h: 11.6, period: 5, onFor: 2.6 }],
  boxes: [
    { id: "box-stone", x: 41, y: 0, w: 1.2, h: 1.2 },
    { id: "box-companion", x: 64.5, y: 0, w: 1.2, h: 1.2 },
  ],
  // the second plate opens it from the other side, so a box pushed back is never stuck behind it
  plates: [
    { id: "plate-fuses", x: 68, y: 0, w: 2.2, door: "door-fuses" },
    { id: "plate-fuses-back", x: 71.8, y: 0, w: 1.6, door: "door-fuses" },
  ],
  doors: [{ id: "door-fuses", x: 70.8, y: 0, w: 0.6, h: 3 }],
  veils: [{ id: "veil-hollow", x: 80, y: -6, w: 2, h: 7.1 }],
  tokens: [{ id: "t-hollow", x: 63.8, y: -10.5 }],
  checkpoints: [
    { id: "fuses", x: 2, y: 0 },
    { id: "curtain", x: 18.6, y: 0 },
    { id: "both", x: 25, y: 0 },
    { id: "stone", x: 38.5, y: 0 },
    { id: "past-stone", x: 55.8, y: 0 },
    { id: "companion", x: 62, y: 0 },
    { id: "past-companion", x: 85, y: 0 },
  ],
};
