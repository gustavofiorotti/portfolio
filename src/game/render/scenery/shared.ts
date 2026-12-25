import type { LevelData, Section, Solid } from "../../core/types";
import type { Builder } from "../builder";
import type { Random } from "../random";

export type Stage = {
  level: LevelData;
  section: Section;
  /** The play plane: throws shadows. */
  near: Builder;
  /** Behind it, fading into the haze: only receives light. */
  far: Builder;
  rnd: Random;
  /** Height of the ceiling over the section's own floor, which is 0 here (scenery/index.ts lifts it). */
  ceiling: number;
  /** Top of the ground at `x`, or null over a pit. */
  floorAt(x: number): number | null;
};

export function floorOf(level: LevelData) {
  return (x: number): number | null => {
    let top: number | null = null;
    for (const s of level.solids) {
      if (s.kind === "ground" && x >= s.x && x <= s.x + s.w) top = Math.max(top ?? -Infinity, s.y + s.h);
    }
    return top;
  };
}

/** Whether a ledge hangs in the air (true) or stands on something. */
export function hangs(level: LevelData, s: Solid): boolean {
  return !level.solids.some((o) => o !== s && o.x < s.x + s.w - 0.05 && o.x + o.w > s.x + 0.05 && Math.abs(o.y + o.h - s.y) < 0.12);
}

export const inside = (s: { x: number; w: number }, section: Section) => {
  const c = s.x + s.w / 2;
  return c >= section.fromX && c < section.toX;
};
