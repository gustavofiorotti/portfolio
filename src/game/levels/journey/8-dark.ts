import { ground, shelf, step, type Stretch } from "./stretch";

const card = (id: string, x: number, w: number, top = 0) => ({ id, x, y: top - 0.3, w, h: 0.3 });

/** The steel door that drops behind him, under a wall that goes up to the ceiling: the only thing the dark does not go through. */
const GATE = { x: 137, w: 1, h: 5 };
const PAST = GATE.x + GATE.w + 0.1;

/**
 * The lights die behind him, all the way, in one flight. Nothing new to learn here: only what he
 * already knows, without stopping, until a steel door falls between him and it. There is no way back.
 */
export const dark: Stretch = {
  width: 146,
  section: { id: "dark", theme: "fuse-room", camera: { height: 9.5, offsetY: 2 } },
  solids: [
    // first: holes, a step, cards, a low spark
    ground(0, 16),
    ground(18.4, 28),
    step(22, 24.5, 0.9),
    ground(33.6, 41),
    ground(43.4, 58),
    // second: up, a leap from the top, and the wind on the other side
    ground(58, 84),
    step(66, 69, 1.2),
    step(69, 72, 2.4),
    shelf(74.4, 77, 2),
    // who keeps high goes over the sparks, straight into the wind
    shelf(79, 81.4, 3),
    shelf(83.2, 85, 3.4),
    ground(94, 116.6),
    // third: cards, and nothing but cards
    ground(131.2, 146),
  ],
  crumbles: [
    card("dark-card-1", 29.4, 1.6),
    card("dark-card-2", 31.4, 1.4),
    card("dark-row-1", 118, 1.8),
    card("dark-row-2", 121, 1.8, 0.4),
    card("dark-row-3", 124.2, 1.6, 0.8),
    card("dark-row-4", 127.2, 1.6, 0.4),
  ],
  hazards: [
    { id: "dark-low", kind: "sparks", x: 37, y: 0, w: 0.9, h: 0.5 },
    { id: "dark-low-2", kind: "sparks", x: 80, y: 0, w: 0.9, h: 0.5 },
  ],
  fans: [{ id: "dark-fan", x: 85, y: -4, w: 7.4, h: 6.4 }],
  // one and only one: a dark that stops and comes back from nowhere is no threat
  chases: [{ id: "dark", triggerX: 9, startX: 2, endX: PAST + 0.4, speed: 4.2 }],
  doors: [{ id: "door-dark", x: GATE.x, y: 0, w: GATE.w, h: GATE.h, shutsPast: PAST }],
  checkpoints: [
    { id: "dark-1", x: 5, y: 0 },
    { id: "dark-2", x: 55, y: 0 },
    { id: "dark-3", x: 102, y: 0 },
    { id: "past-dark", x: 140, y: 0 },
  ],
};

