import type { LevelData, Section } from "../core/types";
import { clamp } from "./synth";

/** Meters over which one place turns into the next, the same as its light. */
const BLEND = 9;

const onFloor = (s: Section, y: number) => y >= (s.fromY ?? -Infinity) && y <= (s.toY ?? Infinity);
const away = (s: Section, x: number) => Math.max(s.fromX - x, x - s.toX, 0);

/** The stretches at this height, when floors lie one over the other; all of them if he is between floors. */
function floorAt(sections: Section[], y: number) {
  const here = sections.filter((s) => onFloor(s, y));
  return here.length ? here : sections;
}

/** The stretch he is in; past the ends of the level, the closest. */
export const sectionAt = (level: LevelData, x: number, y: number): Section | undefined =>
  floorAt(level.sections, y).reduce<Section | undefined>((best, s) => (!best || away(s, x) < away(best, x) ? s : best), undefined);

export type Mix = Map<Section["theme"], number>;

/** How much of each theme is heard there, and how big the place is (1 = an ordinary stretch). */
export function mixAt(level: LevelData, x: number, y: number): { themes: Mix; size: number } {
  let shares = floorAt(level.sections, y).map((s) => ({ s, share: clamp((Math.min(x - s.fromX, s.toX - x) + BLEND / 2) / BLEND, 0, 1) }));
  if (shares.reduce((sum, { share }) => sum + share, 0) < 0.01) {
    const s = sectionAt(level, x, y);
    shares = s ? [{ s, share: 1 }] : [];
  }
  const total = shares.reduce((sum, { share }) => sum + share, 0);
  const themes: Mix = new Map();
  let size = 0;
  for (const { s, share } of shares) {
    if (share <= 0) continue;
    themes.set(s.theme, (themes.get(s.theme) ?? 0) + share / total);
    size += (clamp((s.camera?.height ?? 11) / 11, 0.7, 1.7) * share) / total;
  }
  return { themes, size: size || 1 };
}
