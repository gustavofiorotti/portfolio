import { overlaps } from "./physics";
import * as T from "./tuning";
import type { LevelData, Lift, Rect } from "./types";

/** `k`: how far along its way (0..1); `rest`: seconds left before it leaves the end it is at. */
export type LiftState = { k: number; to: 0 | 1; rest: number };
export type Ride = { rect: Rect; dx: number; dy: number };

export const createLifts = (level: LevelData): LiftState[] => level.lifts.map((l) => ({ k: 0, to: 0, rest: l.rest ?? 0 }));

const smooth = (k: number) => k * k * (3 - 2 * k);

export function liftRect(l: Lift, s: LiftState): Rect {
  const k = smooth(s.k);
  return { x: l.x + (l.toX - l.x) * k, y: l.y + (l.toY - l.y) * k, w: l.w, h: l.h };
}

export const isOn = (r: Rect, floor: Rect) =>
  Math.abs(r.y - (floor.y + floor.h)) < 0.02 && r.x + r.w > floor.x && r.x < floor.x + floor.w;

/** Moves every lift one step and tells how far each one went, for whoever is on top. */
export function stepLifts(level: LevelData, lifts: LiftState[], isDown: (plate: string) => boolean, movers: readonly Rect[]): Ride[] {
  return level.lifts.map((l, i) => {
    const s = lifts[i];
    const before = liftRect(l, s);
    const still = { rect: before, dx: 0, dy: 0 };
    let to = s.to;
    if (l.plate) to = isDown(l.plate) ? 1 : 0;
    else if (s.k === s.to) {
      s.rest -= T.STEP;
      if (s.rest > 0) return still;
      to = s.to === 1 ? 0 : 1;
      s.rest = l.rest ?? 0;
    }
    s.to = to;
    const next = { ...s, k: Math.max(0, Math.min(1, s.k + ((to ? 1 : -1) * T.STEP) / l.seconds)) };
    const after = liftRect(l, next);
    // it waits for whoever is in its way, instead of crushing
    if (movers.some((r) => !isOn(r, before) && overlaps(r, after))) return still;
    s.k = next.k;
    return { rect: before, dx: after.x - before.x, dy: after.y - before.y };
  });
}
