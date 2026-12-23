import type { Extra, LevelData, Wire } from "../../core/types";

type Scene = { extras?: Extra[]; wire: [x: number, y: number][]; sparks?: number[] };

const trace = (id: string, act: Extract<Extra, { kind: "trace" }>["act"], x: number, y = 0): Extra => ({ id, kind: "trace", act, x, y });
const cursor = (id: string, act: Extract<Extra, { kind: "cursor" }>["act"], x: number, y: number, count = 1): Extra => ({ id, kind: "cursor", act, x, y, count });

/**
 * What the place tells without a word, act by act, in each act's own x. The whole of it is in
 * portfolio-materiais/jogo/historia.md: a store of what the site threw away, the dark that comes to
 * clean it, and who used to look after it. Nothing here changes how the game is played.
 *
 * The wire is the way. It never goes where a token is: Bobby hid the food for the drafts off it.
 */
const STORY: Record<string, Scene> = {
  "under-page": {
    extras: [cursor("cursor-first", "sleep", 62.6, 0), trace("lamp-1", "lamp", 74)],
    wire: [[8, 3.4], [16, 4.2], [24, 3.2], [34, 3], [46, 3.4], [56, 5.4], [64, 5], [76, 3.4]],
    sparks: [30],
  },
  "card-depot": {
    extras: [
      { id: "draft-cream", kind: "draft", act: "flee", who: "cream", x: 24, y: 0 },
      trace("bowl-1", "bowl", 100),
    ],
    wire: [[0, 1.2], [8, 1.4], [14, 4.8], [22, 1.6], [32, 1.4], [44, 4.6], [58, 3.2], [72, 4.4], [86, 3], [97, 4.2]],
  },
  narrow: {
    extras: [
      cursor("cursor-rail", "sleep", 38.4, 3, 3),
      { id: "draft-small", kind: "draft", act: "cross", who: "small", x: 50, y: 0 },
      trace("lamp-3", "lamp", 89),
    ],
    wire: [[0, 3.4], [12, 3], [24, 3.6], [38, 6], [48, 5.6], [60, 5], [70, 3], [80, 2.8], [90, 3.2]],
  },
  rollers: {
    extras: [
      trace("punch-old", "punch", 37.4, 1.4),
      trace("punch-new", "punch", 72.9, 1.4),
      trace("fur", "fur", 73.6, 1),
      trace("lamp-4", "lamp", 75),
      trace("bowl-2", "bowl", 75.8),
    ],
    wire: [[0, 3], [8, 2.2], [18, 1.6], [28, 3.2], [40, 3], [56, 3.4], [74, 3]],
  },
  "fuse-room": {
    extras: [
      { id: "draft-grey", kind: "draft", act: "peek", who: "grey", x: 18.2, y: 0 },
      cursor("cursor-fuse", "hover", 25.4, 2.6, 3),
      trace("lamp-5", "lamp", 86),
    ],
    wire: [[0, 3], [12, 3.6], [24, 4], [40, 3.4], [54, 3.8], [66, 4], [80, 5], [90, 3.4]],
    sparks: [24],
  },
  circuits: {
    extras: [
      { id: "bobby-far", kind: "bobby", act: "far", x: 61, y: 0 },
      trace("lamp-6", "lamp", 116),
      { id: "draft-help", kind: "draft", act: "help", who: "grey", door: "door-helped", x: 122.6, y: 0 },
    ],
    wire: [[0, 3.2], [14, 3], [28, 0.6], [40, -0.6], [48, 3], [62, 3.6], [76, 5.4], [88, 4.6], [97, 1.4], [104, 6], [112, 4], [126, 3.6]],
  },
  ducts: {
    extras: [
      cursor("cursor-wind-1", "rise", 9.4, 1, 3),
      cursor("cursor-wind-2", "rise", 25.5, 0, 4),
      trace("lamp-7", "lamp", 118),
    ],
    wire: [[0, 3.4], [12, 5], [24, 3.6], [40, 3], [50, 5.2], [60, 3.6], [76, 5.6], [88, 3], [104, 3.4], [120, 3]],
    sparks: [112],
  },
  dark: {
    extras: [
      cursor("cursor-flee-1", "flee", 10, 2.4, 5),
      trace("lamp-8", "lamp", 53),
      cursor("cursor-lamp-1", "hover", 53, 1.2, 4),
      { id: "draft-run", kind: "draft", act: "run", x: 56.6, y: 0 },
      trace("lamp-9", "lamp", 101),
      cursor("cursor-lamp-2", "hover", 101, 1.2, 5),
    ],
    wire: [[0, 3.2], [20, 3.6], [36, 3], [52, 3.4], [70, 5.2], [88, 4], [104, 3.2], [124, 3.8], [142, 3]],
  },
  quiet: {
    extras: [
      trace("niche", "niche", 15, 0.6),
      cursor("cursor-follow", "follow", 19, 0),
    ],
    wire: [[0, 3], [14, 2.8], [28, 3.4], [40, 2.6], [54, 5], [66, 2.4]],
  },
  "bobby-corner": {
    extras: [
      trace("lamp-last", "lamp", 9.6),
      { id: "drafts-dinner", kind: "draft", act: "gather", x: 13.6, y: 0 },
      cursor("cursor-home", "gather", 11.5, 1.8, 6),
    ],
    wire: [[2, 2], [8, 0.8], [11.5, 0.5]],
  },
};

/** Puts the story on the level it was written for. */
export function tell(level: LevelData): LevelData {
  const extras: Extra[] = [];
  const wire: Wire = { points: [], sparks: [] };
  for (const { id, fromX } of level.sections) {
    const scene = STORY[id];
    if (!scene) continue;
    extras.push(...(scene.extras ?? []).map((e) => ({ ...e, x: e.x + fromX })));
    wire.points.push(...scene.wire.map(([x, y]) => ({ x: x + fromX, y })));
    wire.sparks.push(...(scene.sparks ?? []).map((x) => x + fromX));
  }
  return { ...level, extras, wire };
}
