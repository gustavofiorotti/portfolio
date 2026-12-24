import { ground, wall, type Stretch } from "./stretch";

/** The same kind of key, and what it lasts for is a wind on the other side of a hole, that carries him up. */
export const updraft: Stretch = {
  width: 34,
  section: { id: "updraft", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [ground(0, 10.6), ground(12.2, 34), wall(17, 26, 4.5)],
  plates: [{ id: "key-up", x: 5.8, y: 0, w: 1.4, door: "", holds: 4 }],
  fans: [{ id: "fan-up", x: 15.2, y: 0, w: 1.8, h: 5.6, plate: "key-up" }],
  checkpoints: [{ id: "gust-up", x: 3, y: 0 }],
};
