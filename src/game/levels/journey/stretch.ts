import type { LevelData, Section, Solid } from "../../core/types";

export const DEPTH = 6;

/** One piece of the way, measured from its own left edge (x = 0). `join` puts them side by side. */
export type Stretch = Partial<Omit<LevelData, "width" | "sections" | "start" | "bobby">> & {
  width: number;
  /** How much higher the way leaves than it came in: everything after it stands on that. */
  rise?: number;
  solids: Solid[];
  section: Pick<Section, "id" | "theme" | "camera">;
};

export const ground = (from: number, to: number, top = 0): Solid => ({ x: from, y: top - DEPTH, w: to - from, h: DEPTH, kind: "ground" });
/** Something to climb that stands on the floor at `floor`. */
export const step = (from: number, to: number, top: number, floor = 0): Solid => ({ x: from, y: floor, w: to - from, h: top - floor, kind: "ledge" });
/** A thin platform hanging from above. */
export const shelf = (from: number, to: number, top: number): Solid => ({ x: from, y: top - 0.3, w: to - from, h: 0.3, kind: "ledge" });
/** Too tall to climb without help. */
export const wall = (from: number, to: number, top: number, floor = 0): Solid => ({ x: from, y: floor, w: to - from, h: top - floor, kind: "wall" });

const shift = <T extends { x: number; y: number }>(items: T[] | undefined, by: number, up: number): T[] => (items ?? []).map((i) => ({ ...i, x: i.x + by, y: i.y + up }));

/** The height each stretch starts at. */
export const basesOf = (stretches: Stretch[]) => stretches.map((_, i) => stretches.slice(0, i).reduce((sum, s) => sum + (s.rise ?? 0), 0));

/** Floors that touch at the same height become one, so the seam between two stretches is not an edge. */
function mergeFloors(solids: Solid[]): Solid[] {
  const floors = solids.filter((s) => s.kind === "ground").sort((a, b) => a.x - b.x);
  const merged: Solid[] = [];
  for (const f of floors) {
    const last = merged.at(-1);
    if (last && Math.abs(last.x + last.w - f.x) < 1e-6 && last.y === f.y && last.h === f.h) last.w += f.w;
    else merged.push({ ...f });
  }
  return [...merged, ...solids.filter((s) => s.kind !== "ground")];
}

/** Every hole in the floor is a pit: nobody has to remember to write it down. */
function pits(solids: Solid[]) {
  const floors = solids.filter((s) => s.kind === "ground").sort((a, b) => a.x - b.x);
  return floors.slice(1).flatMap((f, i) => {
    const from = floors[i].x + floors[i].w;
    return f.x - from > 1e-6 ? [{ id: `pit-${i + 1}`, kind: "pit" as const, x: from, y: Math.min(floors[i].y, f.y), w: f.x - from, h: 2 }] : [];
  });
}

const LISTS = ["solids", "hazards", "boxes", "crumbles", "doors", "plates", "fans", "switches", "phantoms", "veils", "tokens", "checkpoints"] as const;

export function join(stretches: Stretch[], ends: { start: LevelData["start"]; bobby: LevelData["bobby"] }): LevelData {
  const level: LevelData = {
    width: 0, ...ends, sections: [], solids: [], hazards: [], boxes: [], crumbles: [], doors: [], plates: [], rollers: [], chases: [],
    fans: [], lifts: [], switches: [], phantoms: [], veils: [], tokens: [], checkpoints: [],
  };
  const bases = basesOf(stretches);
  for (const [i, s] of stretches.entries()) {
    const by = level.width;
    const up = bases[i];
    for (const key of LISTS) (level[key] as { x: number; y: number }[]).push(...shift(s[key] as { x: number; y: number }[] | undefined, by, up));
    level.rollers.push(...(s.rollers ?? []).map((r) => ({ ...r, y: r.y + up, fromX: r.fromX + by, toX: r.toX + by })));
    level.lifts.push(...(s.lifts ?? []).map((l) => ({ ...l, x: l.x + by, y: l.y + up, toX: l.toX + by, toY: l.toY + up })));
    level.chases.push(...(s.chases ?? []).map((c) => ({ ...c, triggerX: c.triggerX + by, startX: c.startX + by, endX: c.endX + by })));
    level.width += s.width;
    level.sections.push({ ...s.section, fromX: by, toX: level.width });
  }
  level.solids = mergeFloors(level.solids);
  level.hazards.push(...pits(level.solids));
  // Bobby is given from the start of the last stretch
  level.bobby = { y: ends.bobby.y + bases[bases.length - 1], x: ends.bobby.x + level.width - stretches[stretches.length - 1].width };
  return level;
}
