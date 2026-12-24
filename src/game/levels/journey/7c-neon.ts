import type { Tube } from "../../core/types";
import { ground, type Stretch } from "./stretch";

const THICK = 0.28;
/** Every failing tube of the number goes by the same clock, each at its own moment. */
const BEAT = 3.4;
const bar = (id: string, x: number, w: number, top: number, onFor?: number, phase = 0): Tube => ({ id, x, y: top - THICK, w, h: THICK, ...(onFor && { period: BEAT, onFor, phase }) });

/** The arrow after it: one tube after another, a little slower than he runs. */
const STEP = 3, ROUND = 5.2, LIT = 1.75, EACH = 0.76;
const TOPS = [0.2, 0.5, 0.8, 0.8, 0.5, 0.2];
const arrow: Tube[] = TOPS.map((top, i) => ({ id: `arrow-${i + 1}`, x: 38.4 + i * STEP, y: top - THICK, w: 1.7, h: THICK, period: ROUND, onFor: LIT, phase: (ROUND * 2 - i * EACH) % ROUND }));

/** The number of the page that does not exist, in the dark. Its tubes are the way, and hold him only while they are lit. */
export const neon: Stretch = {
  width: 64,
  section: { id: "neon", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [ground(0, 8), ground(29.8, 37.2), ground(56, 64)],
  tubes: [
    bar("four-1", 9.3, 4.2, 0.9, 2.5),
    bar("zero-low", 15.2, 3.4, 0.5, 2.3, 1.7),
    bar("zero-high", 15.2, 3.4, 4.4),
    bar("four-2", 20.3, 4.2, 1.3, 2.4),
    bar("dot", 26.2, 1.9, 0.6, 2.2, 1.7),
    ...arrow,
  ],
  checkpoints: [
    { id: "neon", x: 3, y: 0 },
    { id: "neon-arrow", x: 32, y: 0 },
  ],
};
