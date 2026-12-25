import { overlaps, sweep } from "./physics";
import * as T from "./tuning";
import type { Dock, GameView, LevelData, Morph, Rect, Tube } from "./types";

/** Floors that change shape: the dock that swells, the tubes that go out, the icons that turn into others. */
export type Shapes = {
  docks: { /** 0..1: how much it has woken. */ energy: number; tops: number[] }[];
  tubes: boolean[];
  morphs: { on: boolean; /** 0..1: how far it has turned. */ turn: number; /** Seconds since he set it off; null: he has not. */ since: number | null; /** Seconds it still stays turned. */ left: number; there: boolean[] }[];
};

export const createShapes = (level: LevelData): Shapes => ({
  docks: docksOf(level).map((d) => ({ energy: 0, tops: Array.from({ length: d.n }, () => 0) })),
  tubes: tubesOf(level).map((t) => tubeAt(t, 0).on),
  morphs: morphsOf(level).map((m) => ({ on: false, turn: 0, since: null, left: 0, there: m.parts.map((p) => p.off !== null) })),
});

/** Whether it is lit, and for how long still (or how long until it is). */
export function tubeAt(t: Tube, time: number): { on: boolean; left: number } {
  if (t.period === undefined) return { on: true, left: Infinity };
  const at = (time + (t.phase ?? 0)) % t.period;
  const lit = t.onFor ?? t.period / 2;
  return at < lit ? { on: true, left: lit - at } : { on: false, left: t.period - at };
}

const hold = (v: number, from: number, to: number) => Math.min(to, Math.max(from, v));
/** Most levels have none of them. */
const docksOf = (l: LevelData) => l.docks ?? [], tubesOf = (l: LevelData) => l.tubes ?? [], morphsOf = (l: LevelData) => l.morphs ?? [];

const icon = (d: Dock, i: number, top: number): Rect => ({ x: d.x + i * d.w, y: d.y - T.DOCK_DEEP, w: d.w, h: T.DOCK_DEEP + top });

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Where a part is now; one that is there on one side only stays in that place. */
function partAt(m: Morph, s: Shapes["morphs"][number], i: number): Rect {
  const { off, on } = m.parts[i];
  if (!off || !on) return (off ?? on)!;
  return { x: mix(off.x, on.x, s.turn), y: mix(off.y, on.y, s.turn), w: mix(off.w, on.w, s.turn), h: mix(off.h, on.h, s.turn) };
}
const partsOf = (m: Morph, s: Shapes["morphs"][number]) => m.parts.flatMap((_, i) => (s.there[i] ? [partAt(m, s, i)] : []));

export const shapeSolids = (level: LevelData, s: Shapes): Rect[] => [
  ...docksOf(level).flatMap((d, k) => s.docks[k].tops.map((top, i) => icon(d, i, top))),
  ...tubesOf(level).filter((_, i) => s.tubes[i]),
  ...morphsOf(level).flatMap((m, i) => partsOf(m, s.morphs[i])),
];

/** 1 over the icon he is on, less and less for the ones around it. */
function swell(d: Dock, i: number, x: number): number {
  const away = Math.max(0, Math.abs(x - d.x - (i + 0.5) * d.w) - d.w / 2);
  return away >= T.DOCK_REACH ? 0 : Math.cos((Math.PI / 2) * (away / T.DOCK_REACH)) ** 2;
}

const under = (body: Rect, r: Rect) => r.x + r.w > body.x + 1e-6 && r.x < body.x + body.w - 1e-6;

/**
 * One step. `body` and `vx`, `vy`: Gufi's. Returns how far what is under his feet moved him up or
 * down: whatever comes up under him takes him along, and he stays on what sinks.
 */
export function stepShapes(level: LevelData, s: Shapes, time: number, body: Rect, vx: number, vy: number, others: readonly Rect[]): number {
  const before = shapeSolids(level, { ...s, tubes: [] });
  const stood = vy <= 0 && before.some((r) => under(body, r) && Math.abs(r.y + r.h - body.y) < 0.02);
  const x = body.x + body.w / 2;

  docksOf(level).forEach((d, k) => {
    const o = s.docks[k];
    const over = x > d.x && x < d.x + d.n * d.w && body.y > d.y - 0.1 && body.y < d.y + d.rise + T.DOCK_OVER;
    const wanted = over && Math.abs(vx) > T.DOCK_RUNS;
    o.energy = hold(o.energy + (wanted ? T.STEP / T.DOCK_WAKES : -T.STEP / (over ? T.DOCK_SLEEPS : T.DOCK_LEFT)), 0, 1);
    o.tops = o.tops.map((_, i) => d.rise * o.energy * swell(d, i, x));
  });

  morphsOf(level).forEach((m, k) => {
    const o = s.morphs[k];
    const on = vy <= 0 && partsOf(m, o).some((r) => under(body, r) && Math.abs(r.y + r.h - body.y) < 0.02);
    if (m.by === "feet" && on && o.since === null && !o.on) o.since = 0;
    if (o.since !== null) {
      o.since += T.STEP;
      if (o.since >= (m.delay ?? 0)) Object.assign(o, { on: true, since: null, left: m.holds });
    } else if (o.on) {
      // the one that helps him waits for as long as he is on it
      o.left = m.stays && on ? m.holds : o.left - T.STEP;
      if (o.left <= 0) o.on = false;
    }
    o.turn = hold(o.turn + (o.on ? 1 : -1) * (T.STEP / T.MORPH_TIME), 0, 1);
    o.there = m.parts.map((p, i) => {
      const wanted = p.off && p.on ? true : p.off ? !o.on : o.on && o.turn > 0.5;
      // never appears around someone: it waits until they are out
      return wanted && (o.there[i] || !overlaps(body, partAt(m, o, i)));
    });
  });

  // the same for a tube that lights
  s.tubes = tubesOf(level).map((t, i) => tubeAt(t, time).on && (s.tubes[i] || !overlaps(body, t)));

  const tops = shapeSolids(level, { ...s, tubes: [] }).filter((r) => under(body, r));
  const lifted = tops.filter((r) => r.y + r.h > body.y && r.y + r.h - body.y < T.LIFTED && r.y < body.y).map((r) => r.y + r.h);
  // sinking under him: he goes down with it, never faster than he would fall
  const sunk = stood ? tops.map((r) => r.y + r.h).filter((y) => y <= body.y && body.y - y < 0.1) : [];
  if (!lifted.length && !sunk.length) return 0;
  return sweep(body, "y", Math.max(...lifted, ...(lifted.length ? [] : sunk)) - body.y, others);
}

/** His head met something at `reached`: an icon that turns that way turns. */
export function buttShapes(level: LevelData, s: Shapes, reached: Rect) {
  morphsOf(level).forEach((m, k) => {
    const o = s.morphs[k];
    if (m.by === "head" && !o.on && partsOf(m, o).some((r) => overlaps(reached, r))) Object.assign(o, { on: true, left: m.holds });
  });
}

export function publishShapes(level: LevelData, s: Shapes, view: GameView) {
  view.docks = docksOf(level).map((d, i) => ({ id: d.id, energy: s.docks[i].energy, tops: [...s.docks[i].tops] }));
  view.tubes = tubesOf(level).map((t, i) => ({ id: t.id, on: s.tubes[i], left: tubeAt(t, view.time).left }));
  view.morphs = morphsOf(level).map((m, i) => ({ id: m.id, on: s.morphs[i].on, turn: s.morphs[i].turn, left: s.morphs[i].on ? s.morphs[i].left / m.holds : 0, shaking: s.morphs[i].since !== null }));
}
