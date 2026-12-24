import type { Extra, ExtraKind, LevelData } from "../../core/types";

type Sign = [kind: ExtraKind, x: number, y: number, count?: number];

/**
 * What the place tells without a word, act by act, in each act's own x and y. The whole of it is in
 * portfolio-materiais/jogo/historia.md: a store of what the site threw away, the dark that comes to
 * clean it, and who used to look after it. Nothing here changes how the game is played.
 */
const STORY: Record<string, Sign[]> = {
  "under-page": [["cable-spark", 30, 3], ["cursor-asleep", 62.6, 0], ["lamp", 74, 0]],
  "card-depot": [["screens", 12.6, 0], ["draft-flee", 21, 0], ["bowl", 100, 0]],
  narrow: [["draft-below", 17.6, 0], ["ruler", 37.2, 3, 24], ["ruler", 46.2, 3, 24], ["ruler", 58.2, 0, 58], ["frosted", 90.4, 0], ["cursor-asleep", 38.4, 3, 3], ["draft-cross", 50, 0], ["lamp", 89, 0]],
  rollers: [["needle", 74.8, 0], ["draft-sewn", 75.95, 0], ["punch-mark", 37.4, 0], ["punch-mark", 74.6, 0], ["lamp", 77, 0], ["bowl", 77.8, 0], ["fur-scrap", 78.6, 0]],
  // he fell here too: his light is at the bottom, where the food was
  well: [["hose", 24.4, 0], ["lens", 62.8, -4], ["cable-spark", 10, 3], ["fur-scrap", 40, 0], ["lamp", 52, -4], ["cursor-wind", 48, -3, 4], ["cursor-asleep", 7.6, 12.2, 3], ["draft-cross", 34, 17], ["lamp", 58, 17]],
  "fuse-room": [["draft-peek", 18.2, 0], ["cable-spark", 24, 4], ["cursor-light", 25.4, 2.5, 3], ["lamp", 86, 0]],
  circuits: [["bobby-far", 61, 0], ["lamp", 116, 0], ["draft-help", 122, 0]],
  sign: [["sign-four", 9.9, 0], ["sign-four", 13.6, 0]],
  city: [["cable-spark", 6, 3], ["cursor-asleep", 38.4, 6, 3], ["lamp", 60, 0]],
  descent: [["cable-spark", 24, 3.4], ["draft-peek", 32, -4.5], ["lamp", 52, -9]],
  glass: [["cursor-asleep", 22, 0, 3], ["cursor-light", 57, 1.6, 4], ["draft-peek", 76, -5], ["frosted", 92.6, -5], ["fur-scrap", 91, 0], ["lamp", 116, 0]],
  hoist: [["cursor-asleep", 4, 0, 3], ["draft-peek", 36, 0], ["cable-spark", 39, 4], ["fur-scrap", 50, 0], ["lamp", 54, 0], ["bowl", 55, 0]],
  updraft: [["cursor-wind", 16.1, 0, 3], ["fur-scrap", 22, 4.5]],
  heave: [["cable-spark", 22, 7]],
  gusts: [["lamp", 36, 0]],
  dark: [["torch-lit", 105.6, 0], ["cursor-flee", 10, 0, 5], ["lamp", 53, 0], ["cursor-light", 53, 1.6, 4], ["draft-run", 65, 0], ["lamp", 101, 0], ["cursor-light", 101, 1.6, 5]],
  // from here on he is everywhere: what he broke, what he ate, and whom he thinks of
  quiet: [["models", 35.2, 0], ["room", 7.2, 0], ["niche", 16.4, 0], ["cursor-follow", 19, 0], ["shard", 21.5, 0, 1], ["drawing", 30.5, 0, 1], ["sack", 45.2, 0], ["shard", 60.5, 0, 2], ["drawing", 65, 0, 2]],
  homeward: [
    ["punch-mark", 4, 0], ["sack", 6.9, 0], ["lamp", 9, 0], ["bowl", 9.9, 0], ["cursor-asleep", 12, 0, 2],
    ["shard", 16.4, -1, 3], ["lamp", 19, -1], ["bowl", 19.9, -1], ["sack", 21.7, -1, 2],
    ["lamp", 27.5, -2], ["bowl", 28.4, -2], ["drawing", 33, -3, 3],
    ["lamp", 34.8, -3], ["bowl", 35.7, -3], ["sack", 38.3, -3], ["cursor-light", 34.8, -1.4, 3], ["lamp", 40.8, -3], ["bowl", 41.7, -3], ["shard", 44.4, -3, 4],
  ],
  "bobby-corner": [["lamp", 9.6, 0], ["draft-home", 11.5, 0], ["cursor-home", 11.5, 2, 6]],
};

/** Puts the story on the level it was written for. `origins`: where the zero of each act is. */
export function tell(level: LevelData, origins: { x: number; y: number }[]): LevelData {
  const extras: Extra[] = level.sections.flatMap(({ id }, i) =>
    (STORY[id] ?? []).map(([kind, x, y, count], k) => ({ id: `${id}-${kind}-${k + 1}`, kind, x: x + origins[i].x, y: y + origins[i].y, ...(count ? { count } : {}) })),
  );
  return { ...level, extras };
}
