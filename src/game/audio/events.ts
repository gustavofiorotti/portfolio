import { besieged, blowsBetween } from "../core/siege";
import { hazardActive } from "../core/sim";
import { FIX_AT, FIX_FLIES, POUR_FLIES, reunionOf } from "../core/reunion";
import { sectionAt } from "./places";
import type { Fate, GameView, LevelData, Rect, Theme } from "../core/types";

/** Meters per hop, the same as the drawing: his sound falls where his body does. */
const STRIDE = 0.82;
const PUSH_STRIDE = 0.49;
/** The dark puts out one lamp every so many meters. */
const LAMP_EVERY = 3.4;
/** Seconds of warning before sparks come on. */
export const CHARGE = 0.5;

export type Floor = Theme | "crate";

export type GameSound =
  | { kind: "step"; floor: Floor; push: boolean; load: number }
  | { kind: "jump" }
  | { kind: "land"; floor: Floor; speed: number }
  | { kind: "boxLand"; x: number; y: number; speed: number }
  | { kind: "token"; count: number; x: number; y: number }
  | { kind: "caught"; fate: Fate }
  | { kind: "back" }
  | { kind: "light" }
  | { kind: "charge"; x: number; y: number; tall: boolean }
  | { kind: "zap"; x: number; y: number; tall: boolean }
  | { kind: "crack"; x: number; y: number }
  | { kind: "crumbled"; x: number; y: number; glass: boolean; up: boolean }
  | { kind: "tick"; x: number; y: number; hurry: boolean }
  | { kind: "plate"; x: number; y: number; down: boolean }
  | { kind: "doorStop"; x: number; y: number; open: boolean; slams: boolean }
  | { kind: "switch"; x: number; y: number; on: boolean }
  /** Someone on the other side has jumped on the button that opens the door for him. */
  | { kind: "helped"; x: number; y: number }
  | { kind: "veil"; open: boolean }
  | { kind: "dock"; x: number; y: number }
  /** He runs onto another icon of the dock: `n`, which one it is in its row; `force`, how awake it is. */
  | { kind: "icon"; n: number; force: number }
  | { kind: "tube"; x: number; y: number; on: boolean }
  /** An icon as big as a room turns into another, or back. */
  | { kind: "turn"; x: number; y: number; on: boolean }
  | { kind: "arrive"; place: number }
  | { kind: "darkWakes"; dir: 1 | -1 }
  | { kind: "lamp"; x: number }
  | { kind: "darkGone" }
  /** The dark against the door: it lands `wait` seconds from now, so what comes before it is heard too. */
  | { kind: "blow"; x: number; y: number; force: number; wait: number }
  | { kind: "amazed" }
  | { kind: "met" }
  | { kind: "poured"; count: number }
  | { kind: "fixed"; n: number }
  | { kind: "key" }
  | { kind: "eating" }
  | { kind: "happy" };

const middle = (r: Rect) => r.x + r.w / 2;

function floorUnder(view: GameView, level: LevelData): Floor {
  const { x, y } = view.gufi;
  const onCrate = view.boxes.some((b, i) => {
    const { w, h } = level.boxes[i];
    return Math.abs(y - b.y - h) < 0.06 && x > b.x - 0.4 && x < b.x + w + 0.4;
  });
  return onCrate ? "crate" : sectionAt(level, x, y)?.theme ?? "under-page";
}

/** The rush of air before each blow. */
const BLOW_AHEAD = 0.18;
const HURRY = 1.5;
/** Which tick of a key coming back up this is. */
const tickOf = (left: number) => (left < HURRY ? Math.ceil(left * 4) + 100 : Math.ceil(left * 2));

/**
 * Turns the state of the game into things that make noise, by comparing each frame with the one
 * before. The simulation does not know there is sound.
 */
export function createListener(level: LevelData) {
  let prev: GameView | null = null;
  let walked = 0;
  let fall: number[] = [];
  let lamp = 0;
  const going: boolean[] = [];
  let icon = "";
  const greeted = new Set<string>();

  return (view: GameView): GameSound[] => {
    const was = prev;
    prev = view;
    if (!was || view.time < was.time) return [];
    const out: GameSound[] = [];
    const g = view.gufi;
    const dt = view.time - was.time;

    // each stretch greets him once, and never while something is after him
    const section = sectionAt(level, g.x, g.y);
    if (section && greeted.size === 0) greeted.add(section.id);
    else if (section && !greeted.has(section.id) && g.grounded && !g.dead && !view.dark && Math.min(g.x - section.fromX, section.toX - g.x) > 1.5) {
      out.push({ kind: "arrive", place: greeted.size });
      greeted.add(section.id);
    }

    if (view.light > 0 && was.light === 0) out.push({ kind: "light" });
    if (view.respawns !== was.respawns) {
      // everything jumps back to its place: none of it is a sound
      walked = 0;
      fall = [];
      out.push({ kind: "back" });
      return out;
    }
    if (dt === 0) return out;

    if (g.dead && !was.gufi.dead) out.push({ kind: "caught", fate: g.fate });
    if (!g.dead) {
      if (g.sinceLand < was.gufi.sinceLand && g.landSpeed > 1.5) {
        walked = 0;
        out.push({ kind: "land", floor: floorUnder(view, level), speed: g.landSpeed });
      }
      if (g.vy > 3 && was.gufi.vy < g.vy - 2) out.push({ kind: "jump" });
      if (g.grounded && Math.abs(g.vx) > 0.15) {
        walked += Math.abs(g.x - was.gufi.x);
        const stride = g.pushing ? PUSH_STRIDE : STRIDE;
        if (walked >= stride) {
          walked %= stride;
          out.push({ kind: "step", floor: floorUnder(view, level), push: g.pushing, load: g.pushing ? g.load : 0 });
        }
      }
    }

    view.boxes.forEach((b, i) => {
      const before = was.boxes[i];
      if (!before) return;
      const speed = (before.y - b.y) / dt;
      if (speed > 0.5) fall[i] = Math.max(fall[i] ?? 0, speed);
      else {
        if (fall[i] > 1.5 && speed > -0.5) out.push({ kind: "boxLand", x: b.x + level.boxes[i].w / 2, y: b.y, speed: fall[i] });
        fall[i] = 0;
      }
    });

    let count = was.tokens.filter((t) => t.taken).length;
    view.tokens.forEach((t, i) => {
      if (t.taken && !was.tokens[i]?.taken) out.push({ kind: "token", count: ++count, x: level.tokens[i].x, y: level.tokens[i].y });
    });

    level.hazards.forEach((h, i) => {
      if (h.kind !== "sparks" || h.period === undefined) return;
      const at = { x: middle(h), y: h.y, tall: h.h > 1 };
      if (view.hazards[i]?.active && !was.hazards[i]?.active) out.push({ kind: "zap", ...at });
      else if (hazardActive(h, view.time + CHARGE) && !hazardActive(h, was.time + CHARGE)) out.push({ kind: "charge", ...at });
    });

    level.crumbles?.forEach((c, i) => {
      const now = view.crumbles[i], before = was.crumbles[i];
      if (!now || !before) return;
      if (now.shaking && !before.shaking) out.push({ kind: "crack", x: middle(c), y: c.y });
      if (now.broken && !before.broken) out.push({ kind: "crumbled", x: middle(c), y: c.y, glass: c.look === "glass", up: now.butted });
    });

    level.plates?.forEach((p, i) => {
      const down = view.plates[i]?.down;
      const left = (view.plates[i]?.left ?? 0) * (p.holds ?? 0), before = (was.plates[i]?.left ?? 0) * (p.holds ?? 0);
      // it ticks while it comes back up, twice as fast at the end
      if (left > 0 && left < before && tickOf(left) !== tickOf(before)) out.push({ kind: "tick", x: p.x + p.w / 2, y: p.y, hurry: left < HURRY });
      if (down !== was.plates[i]?.down) out.push({ kind: "plate", x: p.x + p.w / 2, y: p.y, down: !!down });
    });
    level.doors?.forEach((d, i) => {
      const now = view.doors[i]?.open, before = was.doors[i]?.open;
      if (d.opensNear !== undefined && before === 0 && now! > 0) {
        const who = level.extras?.find((e) => e.kind === "draft-help" && Math.abs(e.x - d.x) < 8);
        out.push({ kind: "helped", x: who?.x ?? middle(d), y: who?.y ?? d.y });
      }
      if (now !== before && (now === 0 || now === 1)) out.push({ kind: "doorStop", x: middle(d), y: d.y, open: now === 1, slams: now === 0 && d.shutsPast !== undefined });
    });

    // one bump flips every switch of the circuit: only the one he touched is heard, also where one hangs from another
    const heard = new Set<string>();
    level.switches?.forEach((w, i) => {
      const on = view.switches[i]?.on;
      if (on === was.switches[i]?.on || heard.has(w.circuit) || Math.abs(middle(w) - g.x) >= w.w / 2 + 1.2 || Math.abs(w.y - g.y) >= 3) return;
      heard.add(w.circuit);
      out.push({ kind: "switch", x: middle(w), y: w.y, on: !!on });
    });
    if (view.veils?.some((v, i) => v.open && !was.veils[i]?.open)) out.push({ kind: "veil", open: true });
    else if (was.veils?.some((v, i) => v.open && !view.veils[i]?.open)) out.push({ kind: "veil", open: false });
    view.lifts?.forEach((l, i) => {
      const before = was.lifts[i];
      const moves = !!before && Math.hypot(l.x - before.x, l.y - before.y) > 1e-4;
      if (going[i] && !moves) out.push({ kind: "dock", x: l.x + level.lifts[i].w / 2, y: l.y });
      going[i] = moves;
    });

    let under = "";
    level.docks?.forEach((d, i) => {
      const n = Math.floor((g.x - d.x) / d.w);
      const now = view.docks[i];
      if (n < 0 || n >= d.n || g.dead || !g.grounded || !now || now.energy < 0.12 || Math.abs(g.y - d.y - now.tops[n]) > 0.6) return;
      under = `${i}/${n}`;
      if (under !== icon) out.push({ kind: "icon", n, force: now.energy });
    });
    // in the air he is still on the last one: coming down on it again is no other icon
    if (under || g.grounded) icon = under;
    level.tubes?.forEach((t, i) => {
      const on = view.tubes[i]?.on;
      if (on !== was.tubes[i]?.on) out.push({ kind: "tube", x: middle(t), y: t.y, on: !!on });
    });
    level.morphs?.forEach((m, i) => {
      const now = view.morphs[i], before = was.morphs[i];
      const at = m.parts[1].off ?? m.parts[1].on;
      if (!now || !before || !at) return;
      const spot = { x: middle(at), y: at.y };
      if (now.on !== before.on) out.push({ kind: "turn", ...spot, on: now.on });
      if (now.shaking && !before.shaking) out.push({ kind: "crack", ...spot });
      // the same clock as a key coming back up
      const left = now.left * m.holds, last = before.left * m.holds;
      if (!m.stays && now.on && before.on && tickOf(left) !== tickOf(last)) out.push({ kind: "tick", ...spot, hurry: left < HURRY });
    });

    if (view.dark && !was.dark) {
      lamp = view.dark.x + LAMP_EVERY * view.dark.dir;
      out.push({ kind: "darkWakes", dir: view.dark.dir });
    } else if (view.dark && (view.dark.x - lamp) * view.dark.dir >= 0) {
      out.push({ kind: "lamp", x: lamp });
      lamp += LAMP_EVERY * view.dark.dir;
    } else if (!view.dark && was.dark) out.push({ kind: "darkGone" });
    const at = besieged(view.siege);
    if (at !== null) {
      const { x } = view.siege!;
      const before = besieged(was.siege);
      for (const b of blowsBetween(before === null ? 0 : before + BLOW_AHEAD, at + BLOW_AHEAD)) out.push({ kind: "blow", x, y: g.y, force: b.force, wait: Math.max(0, b.at - at) });
    }

    if (view.bobby.mood === "amazed" && was.bobby.mood === "sad") out.push({ kind: "amazed" });
    if (view.bobby.since >= 0) {
      const tokens = view.tokens.filter((t) => t.taken).length;
      const r = reunionOf(tokens);
      const now = (at: number) => view.bobby.since >= at && was.bobby.since < at;
      if (now(0)) out.push({ kind: "met" });
      for (let i = 0; i < tokens; i++) if (now(r.pour + i * r.gap + POUR_FLIES)) out.push({ kind: "poured", count: i });
      if (tokens && now(r.eat)) out.push({ kind: "eating" });
      if (now(r.eaten)) out.push({ kind: "happy" });
      FIX_AT.forEach((at, n) => { if (now(r.build + at + FIX_FLIES)) out.push({ kind: "fixed", n }); });
      if (now(r.key)) out.push({ kind: "key" });
    }
    return out;
  };
}
