import type { Extra, ExtraKind, LevelData } from "../core/types";

/** The figures of these kinds (`LevelData.extras`): only drawn, they never touch the game. */
export const extrasOf = <K extends ExtraKind>(level: LevelData, ...kinds: K[]) =>
  (level.extras ?? []).filter((e): e is Extra & { kind: K } => (kinds as ExtraKind[]).includes(e.kind));
