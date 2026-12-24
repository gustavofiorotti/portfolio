import { ground, wall, type Stretch } from "./stretch";

/** All that keys with a clock have taught him, far apart until now, in one breath: a door over a hole, and a wind. */
export const gusts: Stretch = {
  width: 40,
  section: { id: "gusts", theme: "fuse-room", camera: { height: 9.6, offsetY: 2 } },
  solids: [ground(0, 12), ground(13.8, 40), wall(27.4, 31, 3.8)],
  plates: [
    { id: "key-last", x: 6.4, y: 0, w: 1.4, door: "door-last", holds: 3.2 },
    { id: "key-out", x: 19.2, y: 0, w: 1.4, door: "", holds: 3.4 },
  ],
  doors: [{ id: "door-last", x: 16.6, y: 0, w: 0.6, h: 3 }],
  fans: [{ id: "fan-out", x: 25.6, y: 0, w: 1.8, h: 4.9, plate: "key-out" }],
  checkpoints: [
    { id: "gust-last", x: 3, y: 0 },
    { id: "past-gusts", x: 34, y: 0 },
  ],
};
