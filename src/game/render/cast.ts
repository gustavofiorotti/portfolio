import type { Extra, LevelData } from "../core/types";

type Kind = Extra["kind"];

/** The figures of one kind (`LevelData.extras`): only drawn, they never touch the game. */
export const extrasOf = <K extends Kind>(level: LevelData, kind: K): Extract<Extra, { kind: K }>[] =>
  (level.extras ?? []).filter((e): e is Extract<Extra, { kind: K }> => e.kind === kind);
