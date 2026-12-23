import type { Hazard } from "../../core/types";
import { ground, step, type Stretch } from "./stretch";

const low = (id: string, x: number, pulse?: Pick<Hazard, "period" | "onFor">): Hazard => ({ id, kind: "sparks", x, y: 0, w: 0.9, h: 0.5, ...pulse });
const curtain = (id: string, x: number, period: number, onFor: number): Hazard => ({ id, kind: "sparks", x, y: 0, w: 1.2, h: 3, period, onFor });

/** Low sparks are jumped, curtains are waited for, and a box becomes the stone to cross on. */
export const fuses: Stretch = {
  width: 48,
  section: { id: "fuse-room", theme: "fuse-room", camera: { height: 9, offsetY: 2 } },
  solids: [
    ground(0, 37),
    ground(37, 40.5, -1.2),
    ground(40.5, 48),
    step(40.5, 43, 1.2),
  ],
  hazards: [
    low("low-1", 5, { period: 2.4, onFor: 1.2 }),
    low("low-2", 10),
    low("low-3", 14),
    curtain("curtain-1", 19, 3, 1.7),
    low("low-4", 25.6),
    curtain("curtain-2", 28.5, 2.8, 1.5),
    curtain("curtain-3", 32.2, 2.8, 1.5),
    { id: "trench", kind: "sparks", x: 37, y: -1.2, w: 3.5, h: 0.5 },
  ],
  boxes: [{ id: "box-stone", x: 35.2, y: 0, w: 1.2, h: 1.2 }],
  tokens: [
    { id: "t-between", x: 31, y: 1.9 },
    { id: "t-trench", x: 39.6, y: 2.1 },
  ],
  checkpoints: [
    { id: "fuses", x: 2, y: 0 },
    { id: "curtain", x: 17, y: 0 },
    { id: "both", x: 22.5, y: 0 },
    { id: "trench", x: 34.2, y: 0 },
  ],
};
