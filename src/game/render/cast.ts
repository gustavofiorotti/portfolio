import type { LevelData } from "../core/types";

/**
 * Who else lives in the store room (`LevelData.extras`): only drawn, they never touch the game.
 * An unknown `kind` is left out, so the levels can run ahead of the drawing.
 */
export type Extra = { id: string; kind: string; x: number; y: number; count?: number };

export const extrasOf = (level: LevelData, ...kinds: string[]): Extra[] =>
  ((level as LevelData & { extras?: Extra[] }).extras ?? []).filter((e) => kinds.includes(e.kind));
