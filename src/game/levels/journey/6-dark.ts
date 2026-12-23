import { ground, step, type Stretch } from "./stretch";

/** The lights die behind him. Nothing new to learn here: only what he already knows, without stopping. */
export const dark: Stretch = {
  width: 44,
  section: { id: "dark", theme: "fuse-room", camera: { height: 9.5, offsetY: 2 } },
  solids: [
    ground(0, 12),
    ground(14, 23),
    step(18, 20.5, 0.9),
    ground(28.2, 35.5),
    ground(37.7, 44),
  ],
  crumbles: [
    { id: "dark-card-1", x: 24, y: -0.3, w: 1.6, h: 0.3 },
    { id: "dark-card-2", x: 26.4, y: -0.3, w: 1.4, h: 0.3 },
  ],
  hazards: [{ id: "dark-low", kind: "sparks", x: 32, y: 0, w: 0.9, h: 0.5 }],
  chases: [{ id: "dark", triggerX: 6, startX: -1.5, endX: 41, speed: 3.75 }],
  tokens: [{ id: "t-dark", x: 36.6, y: 1.9 }],
  checkpoints: [
    { id: "dark", x: 2.5, y: 0 },
    { id: "past-dark", x: 41.5, y: 0 },
  ],
};
