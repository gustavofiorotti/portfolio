import { ground, shelf, step, wall, type Stretch } from "./stretch";

/** The hall under the glass floor. */
const LOW = -5;
const PANE = 0.3;
const pane = (id: string, x: number, w: number, top = 0) => ({ id, x, y: top - PANE, w, h: PANE, look: "glass" as const });

/**
 * All of it glass. The dock of the page is its stair: it swells under whoever runs along it, and
 * sinks under whoever stops. Cracked glass holds him once, and the thick one only gives way to a box.
 */
export const glass: Stretch = {
  width: 118,
  section: { id: "glass", theme: "glass-hall", camera: { height: 11, offsetY: 2.6, phoneY: 1.35 } },
  solids: [
    // 1. on firm ground: run, and it lifts him over the wall
    ground(0, 25),
    wall(16, 19.4, 2.8),
    step(19.4, 21, 1.4),
    // 2. the same over a hole, up to a way of cracked panes
    shelf(38.8, 43, 2.9),
    shelf(50.8, 54, 2.2),
    shelf(41.6, 63, 0),
    // 3. nothing goes over this wall: what a box can break is the floor
    shelf(65.4, 82.4, 0),
    wall(68, 71, 6),
    ground(44, 63, LOW),
    ground(63, 65.4, LOW - 1.2),
    ground(65.4, 104.2, LOW),
    // 4. the dock down there, and out through the roof
    shelf(81, 83.6, LOW + 2.8),
    shelf(84, 86, LOW + 3.7),
    shelf(86.2, 97.6, 0),
    wall(103.6, 104.2, -0.3, LOW),
    // 5. once more, over nothing
    ground(110.2, 118),
    wall(110.2, 113, 1.8),
  ],
  docks: [
    { id: "dock-first", x: 6, y: 0, n: 8, w: 1.25, rise: 1.7 },
    { id: "dock-over", x: 26.2, y: 0, n: 9, w: 1.25, rise: 1.7 },
    { id: "dock-low", x: 70, y: LOW, n: 8, w: 1.25, rise: 1.7 },
    { id: "dock-last", x: 98.9, y: 0, n: 8, w: 1.25, rise: 1.7 },
  ],
  crumbles: [
    pane("glass-row-1", 44.2, 1.9, 2.9),
    pane("glass-row-2", 47.3, 1.9, 2.9),
    { ...pane("glass-thick", 63, 2.4), thick: true },
    pane("glass-roof-1", 82.4, 2.1),
    pane("glass-roof-2", 84.5, 1.7),
  ],
  boxes: [{ id: "box-glass", x: 58.4, y: 0, w: 1.2, h: 1.2 }],
  hazards: [
    { id: "low-left", kind: "sparks", x: 52, y: LOW, w: 0.9, h: 0.5 },
    { id: "curtain-glass", kind: "sparks", x: 89, y: LOW, w: 1, h: 4.6, period: 3, onFor: 1.6 },
  ],
  tokens: [
    { id: "t-under-glass", x: 45.4, y: LOW + 0.5 },
    { id: "t-past-roof", x: 102.6, y: LOW + 0.5 },
  ],
  checkpoints: [
    { id: "glass", x: 2, y: 0 },
    { id: "glass-over", x: 22.6, y: 0 },
    { id: "glass-box", x: 56.4, y: 0 },
    { id: "glass-low", x: 67, y: LOW },
    { id: "glass-out", x: 89.4, y: 0 },
    { id: "past-glass", x: 115, y: 0 },
  ],
};
