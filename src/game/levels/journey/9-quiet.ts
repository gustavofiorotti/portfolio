import { ground, shelf, wall, type Stretch } from "./stretch";

/**
 * Nobody after him and nothing to do for a while. Then one last thing to work out, slowly: a bridge
 * of light for the box, and the box under a wind that blows too high to reach from the floor.
 */
export const quiet: Stretch = {
  width: 70,
  section: { id: "quiet", theme: "under-page", camera: { height: 10.5, offsetY: 2.6 } },
  solids: [
    ground(0, 38),
    ground(42.4, 70),
    wall(53, 56, 4.4),
    // the same wind goes higher than the wall
    shelf(46.2, 48.8, 6),
  ],
  switches: [{ id: "switch-quiet", circuit: "quiet", x: 27, y: 1.5, w: 0.4, h: 0.8 }],
  phantoms: [{ id: "ph-quiet", circuit: "quiet", when: true, x: 38, y: -0.3, w: 4.4, h: 0.3 }],
  boxes: [{ id: "box-last", x: 32, y: 0, w: 1.2, h: 1.2 }],
  fans: [{ id: "fan-quiet", x: 50.6, y: 2.9, w: 2.4, h: 4 }],
  veils: [{ id: "veil-quiet", x: 45.8, y: 5.7, w: 3, h: 2 }],
  tokens: [{ id: "t-higher", x: 46.8, y: 6.5 }],
  checkpoints: [
    { id: "quiet", x: 24, y: 0 },
    { id: "past-quiet", x: 59, y: 0 },
  ],
};
