import { ground, type Stretch } from "./stretch";

const DROP = 3;

/**
 * Nothing left to beat: the way goes down, one low terrace after another, to where the light is. On
 * each of them someone has left a small lamp and an empty bowl, closer and closer together, so that
 * before he sees Bobby he already knows who lives here, and what is missing.
 */
export const homeward: Stretch = {
  width: 46,
  rise: -DROP,
  section: { id: "homeward", theme: "under-page", camera: { height: 11, offsetY: 2 } },
  solids: [ground(0, 14), ground(14, 23, -1), ground(23, 31, -2), ground(31, 46, -DROP)],
  checkpoints: [{ id: "homeward", x: 3, y: 0 }],
};
