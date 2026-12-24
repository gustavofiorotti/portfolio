import { DEAD_TIME } from "../core/tuning";
import type { Fate, GameView, LevelData } from "../core/types";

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
  /** How singed his coat is, and how much smoke comes off him, 0..1. */
  burn: number;
  smoke: number;
  /** Pressed into a sheet: how big it is each way. Null: a ball, as always. */
  sheet: { w: number; h: number; d: number } | null;
  /** The black closing in: 0 = away, 1 = shut. */
  shut: number;
};

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The black takes this long to close, and is shut a little before the game puts him back. */
const CLOSING: Record<Fate, number> = { fall: 0.6, shock: 0.5, crush: 0.5, box: 0.5, dark: 0.7 };
const SHUT_FOR = 0.08;

/** The current has him until here; then he drops, smoking. */
const HELD = 1.35;
/** Thickness of what is left under a roller, and how wide a roller is felt to each side of its middle. */
const THIN = 0.07;
const BITE = 0.75;

/** What the roller has done to him so far. */
export type Press = { floor: number; low: number; free: number };
export const newPress = (y: number): Press => ({ floor: y, low: 1, free: 0 });

/** Follows the roller over him: flatter as it comes, and `free` counts from when it has gone by. */
export function press(p: Press, view: GameView, radius: number, dt: number) {
  const { x, y } = view.gufi;
  const over = view.rollers.filter((r) => r.active && Math.abs(r.y - y) < 3).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  const away = over ? Math.abs(over.x - x) : Infinity;
  if (over && p.low === 1) p.floor = over.y - radius;
  if (p.free === 0 && away < BITE) p.low = Math.min(p.low, mix(THIN, 1, smooth(0, BITE, away)));
  // nothing over him (or it is past): whatever was left of him goes flat
  else p.free += dt;
  if (p.free > 0) p.low = Math.max(THIN, p.low - dt * 9);
}

/** A leaf: peels off the floor, faces us, swings down and lies there. `u`: seconds since the roller left him. */
function leaf(d: Dying, p: Press, y: number, u: number, facing: number) {
  const up = smooth(0.12, 0.4, u);
  const down = smooth(1.12, 1.3, u);
  const standing = up * (1 - down);
  d.sheet = { w: mix(1.55, 1.12, standing), h: mix(p.low, 1.12, standing), d: mix(1.25, 0.05, standing) };
  const drop = u < 0.4 ? up : 1 - smooth(0.4, 1.2, u);
  const swing = Math.sin((u - 0.4) * 6.2) * smooth(0.4, 0.6, u) * (1 - smooth(1.05, 1.3, u));
  d.x = swing * 0.42 * facing;
  d.lean = Math.cos((u - 0.4) * 6.2) * 0.5 * smooth(0.3, 0.55, u) * (1 - down) * facing;
  d.y = p.floor - y + drop * 0.95 + Math.abs(swing) * 0.1;
  // flat as paper, and still he blinks at us
  d.eyes = standing * (1 - (Math.abs(u - 0.75) < 0.07 ? 1 : 0));
}

/**
 * `t`: seconds since it happened. `speed`: how fast he was going down. `calm`: reduced motion, only
 * the black. `pressed`: under a roller, what it did to him; `y`: how high he was.
 */
export function dying(fate: Fate, t: number, speed: number, facing: number, calm: boolean, pressed = newPress(0), y = pressed.floor): Dying {
  const shut = DEAD_TIME[fate] - SHUT_FOR;
  const d: Dying = { x: 0, y: 0, tall: 1, lean: 0, eyes: 1, up: 0, bristle: 0, charge: 0, burn: 0, smoke: 0, sheet: null, shut: smooth(shut - CLOSING[fate], shut, t) };
  if (calm) return d;
  if (fate === "fall") {
    // nothing stops him: on he goes, turning over, looking up at where he was
    d.y = -(Math.max(5, speed) * t + 11 * t * t);
    d.tall = 1 + 0.18 * smooth(0, 0.25, t);
    d.lean = facing * t * 0.9;
    d.up = smooth(0, 0.2, t);
  } else if (fate === "shock") {
    // held up stiff by the current, burning; it lets go and he drops on his side, smoking
    const held = 1 - smooth(HELD, HELD + 0.08, t);
    const beat = Math.sin(t * 95) * 0.6 + Math.sin(t * 151) * 0.4;
    // it comes in three long swells and not in flickers: nothing on the screen flashes
    const swell = 0.62 + 0.38 * Math.sin((t / HELD) * Math.PI * 3) ** 2;
    const landed = HELD + 0.2;
    const thud = smooth(landed - 0.04, landed + 0.04, t) * (1 - smooth(landed + 0.04, landed + 0.3, t));
    const twitch = Math.sin(t * 60) * smooth(1.72, 1.76, t) * (1 - smooth(1.82, 1.9, t));
    d.y = (0.42 + Math.sin(t * 7) * 0.05) * smooth(0, 0.08, t) * (1 - smooth(HELD, landed, t) ** 2);
    d.x = beat * 0.055 * held * swell + twitch * 0.02;
    d.tall = 1 + (0.16 + beat * 0.08) * held * swell - 0.34 * thud - 0.1 * smooth(landed, landed + 0.2, t);
    d.lean = beat * 0.09 * held * swell + facing * 0.42 * smooth(HELD, landed + 0.1, t) + twitch * 0.04;
    d.bristle = held * smooth(0, 0.05, t) + 0.3 * (1 - held);
    d.charge = held * smooth(0, 0.07, t) * swell;
    d.burn = smooth(0.25, HELD, t);
    d.smoke = smooth(0.45, HELD, t);
    d.eyes = mix(1.25, 1 - smooth(landed + 0.12, landed + 0.4, t), 1 - held);
  } else if (fate === "crush") {
    if (pressed.free > 0) leaf(d, pressed, y, pressed.free, facing);
    else {
      d.sheet = { w: mix(1.55, 1, pressed.low), h: pressed.low, d: mix(1.25, 1, pressed.low) };
      d.y = (pressed.floor - y) * (1 - pressed.low);
      d.eyes = 1.2 * smooth(0.1, 0.5, pressed.low);
    }
  } else {
    // drawn in, trembling: his eyes are the last thing to go
    d.tall = 1 - 0.24 * smooth(0, 0.9, t);
    d.x = Math.sin(t * 70) * mix(0.01, 0.026, smooth(0, 1, t));
    d.up = 0.5 * smooth(0.1, 0.6, t);
    d.eyes = 1 + 0.15 * smooth(0, 0.3, t) - 1.15 * smooth(1.15, 1.4, t);
  }
  return d;
}

/** His death, while it lasts: remembers how fast he was falling, and what a roller did to him. */
export class Death {
  private speed = 0;
  private pressed: Press | null = null;

  constructor(private level: LevelData, private calm: boolean) {}

  draw(view: GameView, vy: number, dt: number): Dying | null {
    const { gufi: g } = view;
    if (!g.dead) {
      [this.speed, this.pressed] = [Math.max(0, -vy), null];
      return null;
    }
    this.pressed ??= newPress(g.y);
    if (g.fate === "crush") press(this.pressed, view, this.level.rollers[0].r, dt);
    return dying(g.fate, g.deadFor, this.speed, g.facing, this.calm, this.pressed, g.y);
  }
}
