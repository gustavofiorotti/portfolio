import type { LevelData } from "./types";

/** A flat floor under four airs, with Bobby at the end: what the engine's own tests build on. */
export const flat = (over: Partial<LevelData> = {}): LevelData => ({
  width: 88,
  start: { x: 0, y: 0 },
  bobby: { x: 84, y: 0 },
  solids: [{ x: -50, y: -6, w: 200, h: 6, kind: "ground" }],
  hazards: [], boxes: [], crumbles: [], doors: [], plates: [], rollers: [], chases: [], fans: [],
  lifts: [], switches: [], phantoms: [], veils: [], tokens: [],
  checkpoints: [{ id: "s", x: 0, y: 0 }],
  sections: [
    { id: "under-page", fromX: 0, toX: 24, theme: "under-page", camera: { height: 8, offsetY: 1.8 } },
    { id: "card-depot", fromX: 24, toX: 52, theme: "card-depot", camera: { height: 9, offsetY: 2.2 } },
    { id: "fuse-room", fromX: 52, toX: 76, theme: "fuse-room", camera: { height: 9, offsetY: 2 } },
    { id: "bobby-corner", fromX: 76, toX: 88, theme: "bobby-corner", camera: { height: 6.5, offsetY: 1.4 } },
  ],
  ...over,
});
