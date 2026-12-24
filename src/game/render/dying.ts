import { rollerAt } from "../core/machines";
import type { GameView, LevelData } from "../core/types";

/** How he goes, each way with its own picture. The game only says that he did. */
export type Cause = "fall" | "shock" | "crush" | "dark";

const HALF = 0.5;
/** How much further than its own edges something still counts as what got him. */
const NEAR = 0.45;

export function causeOf(level: LevelData, view: GameView): Cause {
  const { x, y } = view.gufi;
  const touches = (h: { x: number; y: number; w: number; h: number }) => x + HALF > h.x - NEAR && x - HALF < h.x + h.w + NEAR && y + 1 > h.y - NEAR && y < h.y + h.h + NEAR;
  if (level.hazards.some((h, i) => h.kind === "sparks" && view.hazards[i]?.active && touches(h))) return "shock";
  if (level.rollers.some((r) => { const at = rollerAt(r, view.time); return at.active && Math.hypot(at.x - x, at.y - y - HALF) < r.r + 1; })) return "crush";
  if (view.dark && (x - view.dark.x) * view.dark.dir < 1.5) return "dark";
  return "fall";
}

export type Dying = {
  /** Added to where the game left him, meters. */
  x: number;
  y: number;
  tall: number;
  lean: number;
  /** Openness of the eyes, and how far up he looks. */
  eyes: number;
  up: number;
  /** Fur on end, 0..1, and the light of the current through him. */
  bristle: number;
  charge: number;
  /** The black closing in: 0 = away, 1 = shut. */
  shut: number;
};

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Until the black is shut, seconds: a little before the game puts him back (DEAD_TIME). */
const SHUT = 0.82;

/** `t`: seconds since it happened. `speed`: how fast he was going down. `calm`: reduced motion, only the black. */
export function dying(cause: Cause, t: number, speed: number, facing: number, calm: boolean): Dying {
  const d: Dying = { x: 0, y: 0, tall: 1, lean: 0, eyes: 1, up: 0, bristle: 0, charge: 0, shut: smooth(cause === "fall" ? 0.2 : 0.42, SHUT, t) };
  if (calm) return d;
  if (cause === "fall") {
    // nothing stops him: on he goes, turning over, looking up at where he was
    d.y = -(Math.max(5, speed) * t + 11 * t * t);
    d.tall = 1 + 0.18 * smooth(0, 0.25, t);
    d.lean = facing * t * 0.9;
    d.up = smooth(0, 0.2, t);
  } else if (cause === "shock") {
    // thrown up stiff by the current, then let go: he drops, singed
    const held = 1 - smooth(0.4, 0.5, t);
    const beat = Math.sin(t * 95) * 0.6 + Math.sin(t * 151) * 0.4;
    d.y = 0.32 * smooth(0, 0.08, t) * (1 - smooth(0.42, 0.6, t));
    d.x = beat * 0.045 * held;
    d.tall = 1 + (0.13 + beat * 0.07) * held - 0.36 * smooth(0.5, 0.66, t);
    d.lean = beat * 0.07 * held;
    d.bristle = held * smooth(0, 0.05, t);
    // one long swell and not a flicker: nothing on the screen flashes
    d.charge = held * smooth(0, 0.07, t);
    d.eyes = 1 - smooth(0.46, 0.58, t);
  } else if (cause === "crush") {
    d.tall = 1 - 0.62 * smooth(0, 0.07, t) + 0.1 * smooth(0.12, 0.3, t);
    d.eyes = 1 - 0.75 * smooth(0, 0.08, t);
  } else {
    // drawn in, trembling: his eyes are the last thing to go
    d.tall = 1 - 0.16 * smooth(0, 0.3, t);
    d.x = Math.sin(t * 70) * 0.014;
    d.eyes = 1 - smooth(0.62, 0.78, t);
  }
  return d;
}
