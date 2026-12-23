import type { LevelData, Section, Solid } from "../../core/types";

export const DEPTH = 6;

/** One piece of the way, measured from its own left edge (x = 0). `join` puts them side by side. */
export type Stretch = Partial<Omit<LevelData, "width" | "sections" | "start" | "bobby">> & {
  width: number;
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

const shift = <T extends { x: number }>(items: T[] | undefined, by: number): T[] => (items ?? []).map((i) => ({ ...i, x: i.x + by }));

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
    return f.x - from > 1e-6 ? [{ id: `pit-${i + 1}`, kind: "pit" as const, x: from, y: -DEPTH, w: f.x - from, h: 2 }] : [];
  });
}

export function join(stretches: Stretch[], ends: { start: LevelData["start"]; bobby: LevelData["bobby"] }): LevelData {
  const level: LevelData = {
    width: 0, start: ends.start, bobby: ends.bobby, sections: [],
    solids: [], hazards: [], boxes: [], crumbles: [], doors: [], plates: [], rollers: [], chases: [],
    fans: [], lifts: [], switches: [], phantoms: [], veils: [], tokens: [], checkpoints: [],
  };
  for (const s of stretches) {
    const by = level.width;
    level.solids.push(...shift(s.solids, by));
    level.hazards.push(...shift(s.hazards, by));
    level.boxes.push(...shift(s.boxes, by));
    level.crumbles.push(...shift(s.crumbles, by));
    level.doors.push(...shift(s.doors, by));
    level.plates.push(...shift(s.plates, by));
    level.fans.push(...shift(s.fans, by));
    level.lifts.push(...shift(s.lifts, by).map((l) => ({ ...l, toX: l.toX + by })));
    level.switches.push(...shift(s.switches, by));
    level.phantoms.push(...shift(s.phantoms, by));
    level.veils.push(...shift(s.veils, by));
    level.tokens.push(...shift(s.tokens, by));
    level.checkpoints.push(...shift(s.checkpoints, by));
    level.rollers.push(...(s.rollers ?? []).map((r) => ({ ...r, fromX: r.fromX + by, toX: r.toX + by })));
    level.chases.push(...(s.chases ?? []).map((c) => ({ ...c, triggerX: c.triggerX + by, startX: c.startX + by, endX: c.endX + by })));
    level.width += s.width;
    level.sections.push({ ...s.section, fromX: by, toX: level.width });
  }
  level.solids = mergeFloors(level.solids);
  level.hazards.push(...pits(level.solids));
  // Bobby is given from the start of the last stretch
  level.bobby = { ...ends.bobby, x: ends.bobby.x + level.width - stretches[stretches.length - 1].width };
  return level;
}
