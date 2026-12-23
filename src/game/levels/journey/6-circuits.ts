import { ground, shelf, step, wall, type Stretch } from "./stretch";

const card = (id: string, circuit: string, when: boolean, x: number, w: number, top = 0) => ({ id, circuit, when, x, y: top - 0.3, w, h: 0.3 });
/** Over his head: walking under it does nothing, he has to jump into it. */
const above = (id: string, circuit: string, x: number) => ({ id, circuit, x, y: 1.5, w: 0.4, h: 0.8 });

/**
 * Wall switches, like the one Bobby pulled out: each touch swaps what exists. Seen first, then
 * needed halfway, then hit in mid-air, then with a box, then at every turn of a climb.
 */
export const circuits: Stretch = {
  width: 128,
  section: { id: "circuits", theme: "fuse-room", camera: { height: 9.5, offsetY: 2.2 } },
  solids: [
    // 1. a switch, and the bridge it brings
    ground(0, 10),
    ground(15.6, 24),
    // 2. one half of the way at a time: the switch is on the rest between them
    shelf(29.4, 33, 0),
    // a shelf that only the wrong half leads to
    shelf(36.4, 38.2, 2.6),
    ground(38.6, 48),
    // 3. a switch in the middle of the jump
    ground(58.4, 64),
    // 4. the box sits on something that can stop existing
    ground(66.4, 128),
    wall(84, 87, 2.4),
    // 5. the climb
    shelf(93.6, 95.9, 5),
    wall(104, 108, 5.2),
    step(108, 110, 3.6),
    step(110, 112, 1.8),
  ],
  // 6. nobody's plate, no box, no switch: someone opens it from the other side
  doors: [{ id: "door-helped", x: 120, y: 0, w: 0.6, h: 3.4, opensNear: 3 }],
  switches: [
    above("switch-bridge", "bridge", 6),
    above("switch-halves", "halves", 21),
    above("switch-halves-rest", "halves", 31.2),
    { id: "switch-air", circuit: "air", x: 52.9, y: 0.4, w: 0.4, h: 2.6 },
    above("switch-box", "box", 69.5),
    { id: "switch-climb", circuit: "climb", x: 100.2, y: 2.1, w: 0.3, h: 5 },
  ],
  phantoms: [
    card("ph-bridge", "bridge", true, 10.4, 4.8),
    card("ph-half-1", "halves", true, 26, 2),
    card("ph-half-2", "halves", false, 34.6, 2),
    card("ph-wrong", "halves", true, 33.8, 1.4, 1.3),
    card("ph-air-1", "air", false, 50, 1.8),
    card("ph-air-2", "air", true, 54.4, 2),
    card("ph-box", "box", false, 72.6, 2.2, 3),
    { id: "ph-gate", circuit: "box", when: true, x: 78.6, y: 0, w: 0.5, h: 3.4 },
    card("ph-climb-1", "climb", false, 97.6, 2, 1.3),
    card("ph-climb-2", "climb", true, 101.2, 2, 2.6),
    card("ph-climb-3", "climb", false, 97.6, 2, 3.8),
    card("ph-climb-4", "climb", true, 101.5, 1.7, 5),
  ],
  boxes: [{ id: "box-circuit", x: 73.1, y: 3, w: 1.2, h: 1.2 }],
  veils: [
    { id: "veil-wrong", x: 36, y: 2.3, w: 2.6, h: 2 },
    { id: "veil-climb", x: 93.2, y: 4.7, w: 3, h: 2 },
  ],
  tokens: [
    { id: "t-wrong-half", x: 37.5, y: 3.1 },
    { id: "t-climb", x: 94.2, y: 5.5 },
  ],
  checkpoints: [
    { id: "circuits", x: 2, y: 0 },
    { id: "halves", x: 17.4, y: 0 },
    { id: "air", x: 41, y: 0 },
    { id: "past-air", x: 60, y: 0 },
    { id: "box-circuit", x: 67.6, y: 0 },
    { id: "climb", x: 89.5, y: 0 },
    { id: "past-climb", x: 114, y: 0 },
  ],
};
