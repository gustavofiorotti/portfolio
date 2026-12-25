import type { Solid, Theme } from "../../core/types";
import type { Paint } from "../builder";
import { inside, type Stage } from "./shared";

const FLOORS: Record<Theme, { top: Paint; mass: string; tile: [number, number]; gap: number }> = {
  "under-page": { top: { color: "#4a5557", shine: 0.35, wear: 0.45 }, mass: "#1c2326", tile: [1.6, 3.4], gap: 0.05 },
  "card-depot": { top: { color: "#54544e", shine: 0.25, wear: 0.5 }, mass: "#22221f", tile: [2.2, 4.2], gap: 0.04 },
  "fuse-room": { top: { color: "#3d3b3e", shine: 0.6, wear: 0.45 }, mass: "#17161a", tile: [1.1, 1.1], gap: 0.06 },
  "glass-hall": { top: { color: "#4d666b", shine: 0.9, wear: 0.3 }, mass: "#132022", tile: [1.9, 2.3], gap: 0.05 },
  "bobby-corner": { top: { color: "#6d4a33", shine: 0.25, wear: 0.4 }, mass: "#2a1910", tile: [2.6, 4.6], gap: 0.02 },
};

/** What the ground under each floor is made of. */
export const massOf = (theme: Theme): Paint => ({ color: FLOORS[theme].mass, wear: 0.8 });

/** Depth rows of the floor: it runs well behind the play plane and ends a little in front of it. */
const ROWS: [number, number][] = [[2.3, 0.75], [0.7, -1.1], [-1.15, -3.2], [-3.25, -6]];

const THIN = 7;
/** Past the bottom of the widest view, from the highest floor to the lowest. */
const DEEP = 34;

/** What a floor stands on, as [from, to, depth]: solid all the way down, but only a roof where there is a way underneath. */
export function massUnder(solids: Solid[], top: number, from: number, to: number): [number, number, number][] {
  const below = solids.filter((o) => o.y + o.h < top - THIN + 0.1 && o.x < to && o.x + o.w > from);
  const cuts = [...new Set([from, to, ...below.flatMap((o) => [o.x, o.x + o.w])])].filter((x) => x >= from && x <= to).sort((a, b) => a - b);
  const out: [number, number, number][] = [];
  cuts.slice(1).forEach((end, i) => {
    const middle = (cuts[i] + end) / 2;
    const depth = below.some((o) => middle > o.x && middle < o.x + o.w) ? THIN : DEEP;
    const last = out.at(-1);
    if (last && last[2] === depth) last[1] = end;
    else out.push([cuts[i], end, depth]);
  });
  return out;
}

/** The ground: worn plates over a dark mass, slightly uneven, never above the collision height. */
export function ground({ level, section, near, rnd }: Stage) {
  const f = FLOORS[section.theme];
  for (const s of level.solids) {
    if (s.kind !== "ground") continue;
    const from = Math.max(s.x, section.fromX);
    const to = Math.min(s.x + s.w, section.toX);
    if (to - from < 0.01) continue;
    const top = s.y + s.h;
    for (const [x, end, depth] of massUnder(level.solids, top, from, to)) near.earth(x, top - depth, -1.89, end - x, depth - 0.1, 8.22, massOf(section.theme));
    for (const [front, back] of ROWS) {
      let x = from;
      while (x < to - 0.01) {
        let w = Math.min(to - x, rnd.range(...f.tile));
        if (to - x - w < 0.5) w = to - x;
        const sunk = front > 0 && back < 0 ? 0 : rnd.range(0, 0.035);
        near.block(x + f.gap / 2, top - 0.22 - sunk, (front + back) / 2, w - f.gap, 0.22, front - back - 0.05, f.top);
        x += w;
      }
    }
  }
}

/** Ledges and walls that stand in the way, drawn as what each theme is made of. */
export function solidsOf(stage: Stage, draw: (s: Stage["level"]["solids"][number]) => void) {
  for (const s of stage.level.solids) if (s.kind !== "ground" && inside(s, stage.section)) draw(s);
}
