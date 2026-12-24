import type { Extra, GameView, LevelData } from "../core/types";
import { sparksAt, sparkTick } from "../render/spark-clock";
import { spit } from "./electric";
import { draft, flutter } from "./folk";
import { near, reachOf, sideOf } from "./loops";
import { spot, vary, type Stage } from "./synth";
import { sigh } from "./voices";

/** From how close each of them reacts, in meters: the same as where the drawing makes them move. */
const REACH: Partial<Record<Extra["kind"], number>> = {
  "cursor-asleep": 3, "cursor-follow": 2.2,
  "draft-flee": 4.5, "draft-cross": 7, "draft-peek": 9, "draft-help": 4.2, "draft-run": 6, "draft-home": 9,
  "bobby-far": 10,
};
/** These never do anything in particular: they are only there, and now and then one hears them. */
const MURMUR: Partial<Record<Extra["kind"], [from: number, to: number]>> = {
  "cursor-light": [3, 8], "cursor-wind": [2.5, 6], "cursor-home": [3, 8],
};

/** The ones who live there. Each reacts to him once, except those that only murmur. */
export function createCrowd(s: Stage, level: LevelData) {
  const extras = level.extras ?? [];
  const met = new Set<string>();
  const next = new Map<string, number>();
  const wires = extras.filter((e) => e.kind === "cable-spark");
  let tick = -1;

  return (view: GameView, now: number, hushed: boolean) => {
    const g = view.gufi;
    if (sparkTick(view.time) !== tick) {
      tick = sparkTick(view.time);
      wires.forEach((e, seed) => {
        const v = near(reachOf(e.x - g.x, e.y - g.y), 14);
        if (v > 0.02 && sparksAt(seed, view.time)) spit(s, spot(s, { pan: sideOf(e.x - g.x), gain: v * 0.6, room: 0.5 }), now + 0.004);
      });
    }
    for (const e of extras) {
      const dx = e.x - g.x;
      if (Math.abs(dx) > 14 || Math.abs(e.y - g.y) > 6) continue;
      const out = (gain: number) => spot(s, { pan: sideOf(dx), gain: gain * (0.35 + 0.65 * near(dx, 14)), room: 0.6 });

      const every = MURMUR[e.kind];
      if (every) {
        if (hushed || now < (next.get(e.id) ?? 0)) continue;
        if (next.has(e.id)) flutter(s, out(0.8), now + 0.02);
        next.set(e.id, now + vary(...every));
        continue;
      }
      if (met.has(e.id)) continue;
      if (e.kind === "cursor-flee" ? !view.dark : Math.abs(dx) > (REACH[e.kind] ?? -1)) continue;
      if (e.kind === "draft-home" && view.bobby.mood === "sad") continue;
      met.add(e.id);
      const at = now + 0.02;
      switch (e.kind) {
        case "cursor-asleep":
        case "cursor-flee":
          for (let i = 0; i < Math.min(4, e.count ?? 1); i++) flutter(s, out(1), at + i * vary(0.06, 0.16), true);
          break;
        case "cursor-follow": flutter(s, out(1), at); break;
        case "draft-flee": draft(s, out(1), at, 0, "flee", 0.75); break;
        case "draft-cross": draft(s, out(0.5), at + 0.4, 2, "flee"); break;
        case "draft-peek": draft(s, out(0.8), at + 0.5, 1, "peek"); break;
        case "draft-help": draft(s, out(1), at + 0.3, 1, "help"); break;
        case "draft-run": [0, 1, 2].forEach((who) => draft(s, out(0.9), at + who * 0.28, who, "flee")); break;
        case "draft-home": [0, 1, 2].forEach((who) => draft(s, out(1), at + 1.2 + who * 0.55, who, "glad")); break;
        case "bobby-far": sigh(s, out(0.5), at + 0.3); break;
      }
    }
  };
}
