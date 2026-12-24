import { createLifts, liftRect, stepLifts, type LiftState, type Ride } from "./lifts";
import { EPS, overlaps } from "./physics";
import * as T from "./tuning";
import type { Chase, Door, Fan, GameView, LevelData, Rect, Roller } from "./types";

/** What the level does by itself: floors that give way, doors on plates, rolling things, the dark. */
export type Machines = {
  /** Seconds since something stepped on it; null while it is at rest. */
  crumbles: { since: number | null; y: number; vy: number }[];
  doors: number[];
  /** Seconds Gufi has been waiting by each `opensNear` door; past HELP_TIME it stays open. */
  waited: number[];
  /** Seconds each plate still counts as down; 0: up. */
  plates: number[];
  lifts: LiftState[];
  /** Circuits that are on. */
  circuits: Set<string>;
  /** Switches Gufi is touching: each touch flips once. */
  touched: boolean[];
  phantoms: boolean[];
  /** The chase that is on, and where its front is. */
  chase: { index: number; x: number } | null;
  /** Where he was put down: a chase already on around there waits until he sets off. */
  from: number;
  /** Seconds each roller has been running; null: nobody is in its way, so it waits inside its pipe. */
  rollers: (number | null)[];
  /** Chases already outrun. */
  outrun: Set<number>;
};

export const createMachines = (level: LevelData, circuits: Iterable<string> = []): Machines => {
  const on = new Set(circuits);
  return {
  crumbles: level.crumbles.map((c) => ({ since: null, y: c.y, vy: 0 })),
  doors: level.doors.map(() => 0),
  waited: level.doors.map(() => 0),
  plates: level.plates.map(() => 0),
  lifts: createLifts(level),
  circuits: on,
  touched: level.switches.map(() => false),
  phantoms: level.phantoms.map((p) => on.has(p.circuit) === p.when),
  chase: null,
  from: -Infinity,
  rollers: level.rollers.map(() => null),
  outrun: new Set(),
  };
};

const doorRect = (d: Door, open: number): Rect => ({ x: d.x, y: d.y + open * (d.sinks ? -d.h : d.h), w: d.w, h: d.h });
const firm = (c: Machines["crumbles"][number]) => c.since === null || c.since < T.CRUMBLE_SHAKE;

/** Everything the machines put in the way right now. */
export function machineSolids(level: LevelData, m: Machines): Rect[] {
  return [
    ...level.crumbles.filter((_, i) => firm(m.crumbles[i])),
    ...level.doors.map((d, i) => doorRect(d, m.doors[i])),
    ...level.lifts.map((l, i) => liftRect(l, m.lifts[i])),
    ...level.phantoms.filter((_, i) => m.phantoms[i]),
  ];
}

const standsOn = (r: Rect, top: number, x: number, w: number, margin: number) =>
  Math.abs(r.y - top) < 0.02 && r.x + r.w > x + margin && r.x < x + w - margin;

/**
 * One step. `movers`: Gufi first, then the boxes: whoever can weigh on a plate or be under a door.
 * Returns how far each lift moved, for whoever rides it.
 */
export function stepMachines(level: LevelData, m: Machines, movers: readonly Rect[]): Ride[] {
  level.crumbles.forEach((c, i) => {
    const s = m.crumbles[i];
    if (s.since === null) {
      if (movers.some((r) => standsOn(r, c.y + c.h, c.x, c.w, 0))) s.since = 0;
      return;
    }
    s.since += T.STEP;
    if (firm(s)) return;
    s.vy -= T.GRAVITY * T.STEP;
    s.y += s.vy * T.STEP;
    if (s.since > T.CRUMBLE_SHAKE + T.CRUMBLE_BACK && !movers.some((r) => overlaps(r, c))) {
      Object.assign(s, { since: null, y: c.y, vy: 0 });
    }
  });

  level.plates.forEach((p, i) => {
    m.plates[i] = movers.some((r) => standsOn(r, p.y, p.x, p.w, T.PLATE_BITE)) ? (p.holds ?? T.STEP) : Math.max(0, m.plates[i] - T.STEP - 1e-9);
  });

  level.doors.forEach((d, i) => {
    if (d.opensNear !== undefined && m.waited[i] < T.HELP_TIME) {
      const near = Math.abs(movers[0].x + movers[0].w / 2 - (d.x + d.w / 2)) < d.opensNear;
      m.waited[i] = near ? m.waited[i] + T.STEP : 0;
    }
    const held = m.waited[i] >= T.HELP_TIME || level.plates.some((p, k) => p.door === d.id && m.plates[k] > 0);
    const next = Math.max(0, Math.min(1, m.doors[i] + ((held ? 1 : -1) * T.STEP) / T.DOOR_TIME));
    // coming down, it waits for whoever is under it
    if (next < m.doors[i] && movers.some((r) => overlaps(r, doorRect(d, next)))) return;
    m.doors[i] = next;
  });

  level.rollers.forEach((r, i) => {
    const gone = m.rollers[i] === null ? null : m.rollers[i]! + T.STEP;
    // whoever leaves the way sees the one already rolling to its end
    m.rollers[i] = inWay(r, movers[0], gone !== null) || (gone !== null && rollerAt(r, gone).active) ? (gone ?? 0) : null;
  });

  level.switches.forEach((w, i) => {
    const touching = overlaps(movers[0], w);
    if (touching && !m.touched[i] && !m.circuits.delete(w.circuit)) m.circuits.add(w.circuit);
    m.touched[i] = touching;
  });
  level.phantoms.forEach((p, i) => {
    const wanted = m.circuits.has(p.circuit) === p.when;
    // never appears around someone: it waits until they are out
    if (wanted && !m.phantoms[i] && movers.some((r) => overlaps(r, p))) return;
    m.phantoms[i] = wanted;
  });

  return stepLifts(level, m.lifts, (id) => pressed(level, m, id), movers);
}

export const fanOn = (f: Fan, time: number) =>
  f.period === undefined || (time + (f.phase ?? 0)) % f.period < (f.onFor ?? f.period / 2);

const pressed = (level: LevelData, m: Machines, id: string) => level.plates.some((p, k) => p.id === id && m.plates[k] > 0);
const blows = (level: LevelData, m: Machines, f: Fan, time: number) => (f.plate === undefined ? fanOn(f, time) : pressed(level, m, f.plate));

export const inFan = (level: LevelData, m: Machines, time: number, body: Rect) =>
  level.fans.some((f) => overlaps(body, f) && blows(level, m, f, time));

/** How high the wind under a box takes it, or null: all of it has to be in there, or it would catch on the edge of a floor beside the wind. */
export function windUnder(level: LevelData, m: Machines, time: number, box: Rect): number | null {
  const inside = (o: Fan) => box.x >= o.x - EPS && box.x + box.w <= o.x + o.w + EPS;
  const f = level.fans.find((o) => inside(o) && box.y <= o.y + o.h && box.y + box.h > o.y && blows(level, m, o, time));
  return f ? f.y + f.h : null;
}

/** Between the ends of its run, or over it; to set it off he must also have come as far as `trip`. */
function inWay(r: Roller, body: Rect, running: boolean): boolean {
  const x = body.x + body.w / 2;
  if (x < Math.min(r.fromX, r.toX) || x > Math.max(r.fromX, r.toX) || Math.abs(body.y - r.y) > T.ROLLER_FLOOR) return false;
  return running || r.trip === undefined || (x - r.trip) * Math.sign(r.toX - r.fromX) >= 0;
}

/** Where a roller is `time` seconds after it was set off. */
export function rollerAt(r: Roller, time: number): { x: number; y: number; active: boolean } {
  const y = r.y + r.r;
  const since = time - (r.delay ?? 0);
  const way = Math.abs(r.toX - r.fromX);
  const gone = since < 0 ? Infinity : (since % r.every) * r.speed;
  if (gone > way) return { x: r.fromX, y, active: false };
  return { x: r.fromX + Math.sign(r.toX - r.fromX) * gone, y, active: true };
}

/** What got him does not stop for him: the rollers on their way go on, over him if they must. */
export function rollOn(m: Machines) {
  m.rollers = m.rollers.map((t) => (t === null ? null : t + T.STEP));
}

/** A little kinder than the drawing: brushing the rim is forgiven. */
export function rollerHits(r: Roller, time: number | null, body: Rect): boolean {
  if (time === null) return false;
  const at = rollerAt(r, time);
  if (!at.active) return false;
  const dx = at.x - Math.max(body.x, Math.min(at.x, body.x + body.w));
  const dy = at.y - Math.max(body.y, Math.min(at.y, body.y + body.h));
  return Math.hypot(dx, dy) < r.r - T.ROLLER_GRACE;
}

/** Moves the dark; true when it got him. */
export function stepChase(level: LevelData, m: Machines, x: number, y: number): boolean {
  if (!m.chase) {
    if (Math.abs(x - m.from) < T.SET_OFF) return false;
    const index = level.chases.findIndex((c, i) => {
      const dir = chaseDir(c);
      return !m.outrun.has(i) && onFloor(c, y) && x * dir >= c.triggerX * dir && x * dir < c.endX * dir;
    });
    if (index < 0) return false;
    // from a checkpoint halfway, it starts as far behind him as it did at the trigger
    const c = level.chases[index];
    const dir = chaseDir(c);
    m.chase = { index, x: dir * Math.max(c.startX * dir, (x - (c.triggerX - c.startX)) * dir) };
  }
  const c = level.chases[m.chase.index];
  const dir = chaseDir(c);
  m.chase.x += dir * c.speed * T.STEP;
  if (m.chase.x * dir >= c.endX * dir) {
    m.outrun.add(m.chase.index);
    m.chase = null;
    return false;
  }
  return m.chase.x * dir > x * dir;
}

const chaseDir = (c: Chase): 1 | -1 => (c.endX < c.triggerX ? -1 : 1);
const onFloor = (c: Chase, y: number) => y >= (c.fromY ?? -Infinity) && y <= (c.toY ?? Infinity);
/** Whoever starts here has already left this chase behind. */
export const beyondChase = (c: Chase, at: { x: number; y: number }) => onFloor(c, at.y) && (at.x - c.endX) * chaseDir(c) >= 0;

export function publishMachines(level: LevelData, m: Machines, view: GameView, body: Rect) {
  view.crumbles = level.crumbles.map((c, i) => {
    const s = m.crumbles[i];
    return { id: c.id, y: s.y, shaking: s.since !== null && firm(s) };
  });
  view.doors = level.doors.map((d, i) => ({ id: d.id, open: m.doors[i] }));
  view.plates = level.plates.map((p, i) => ({ id: p.id, down: m.plates[i] > 0, ...(p.holds && { left: m.plates[i] / p.holds }) }));
  view.rollers = level.rollers.map((r, i) => ({ id: r.id, ...rollerAt(r, m.rollers[i] ?? -1) }));
  view.fans = level.fans.map((f) => ({ id: f.id, active: blows(level, m, f, view.time) }));
  view.lifts = level.lifts.map((l, i) => {
    const { x, y } = liftRect(l, m.lifts[i]);
    return { id: l.id, x, y };
  });
  view.switches = level.switches.map((w) => ({ id: w.id, on: m.circuits.has(w.circuit) }));
  view.phantoms = level.phantoms.map((p, i) => ({ id: p.id, solid: m.phantoms[i] }));
  // only to who is in there with his feet: a jump under it that brushes it with the head shows nothing
  const feet = { x: body.x, y: body.y, w: body.w, h: 0.05 };
  view.veils = level.veils.map((v, i) => ({ id: v.id, open: overlaps(feet, v) || ((view.veils[i]?.open ?? false) && overlaps(body, v)) }));
  view.dark = m.chase && { x: m.chase.x, dir: chaseDir(level.chases[m.chase.index]) };
}
