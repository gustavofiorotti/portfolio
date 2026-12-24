import type { Spot } from "../core/types";
import type { Face } from "./face";

/** Looks around where the logo was, and then one long fall into the game. Seconds. */
export const LOOK = 1.45;
export const FALL = 2.15;
export const ARRIVAL = LOOK + FALL;

/** The logo's own eyes (BrandLogo.tsx), measured in this ball's units. */
export const LOGO_FACE: Face = { open: 1.16, width: 1.19, lidA: 0, lidO: 0.4, happy: 0 };

export type Flight = Spot & {
  /** 1 = lit like the logo, facing the lens; 0 = the game's light and pose. */
  logo: number;
  /** 0 facing us, 1 turned the way the game starts. */
  turn: number;
  /** Where the eyes and the head go while he looks around (-1..1), and up/down. */
  look: number;
  nod: number;
  lean: number;
  tall: number;
  trail: { x: number; y: number };
  /** 1 open, 0 shut. */
  lids: number;
  landed: boolean;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const bump = (a: number, b: number, v: number) => Math.sin(clamp((v - a) / (b - a)) * Math.PI) ** 2;

function place(from: Spot, to: Spot, s: number): Spot {
  const u = clamp((s - LOOK) / FALL);
  // sideways he starts early and eases out; down he starts late and still has weight when he lands
  const kx = smooth(0, 1, u ** 0.9);
  const ky = 3 * u * u - 2 * u ** 3 + 0.75 * (u ** 3 - u * u);
  const span = Math.hypot(to.x - from.x, to.y - from.y);
  // a ball of fluff does not drop straight: it swings, less and less
  const swing = Math.sin(u * Math.PI * 3) * (1 - u) * u * span * 0.11;
  // gathers himself upwards before letting go
  const rise = bump(LOOK - 0.35, LOOK + 0.5, s) * from.size * 0.32;
  return {
    x: from.x + (to.x - from.x) * kx + swing,
    y: from.y + (to.y - from.y) * ky - rise,
    // equal ratios in equal times: the growth reads as coming closer, not as being inflated
    size: from.size * (to.size / from.size) ** smooth(0.04, 0.96, u),
  };
}

/** Where the opening's Gufi is at `s` seconds: from the header's logo to the first frame of the game. */
export function flight(from: Spot, to: Spot, s: number): Flight {
  const u = clamp((s - LOOK) / FALL);
  const p = place(from, to, s);
  const step = 1 / 120;
  const q = place(from, to, Math.max(0, s - step));
  const out = 1 - smooth(0.78, 1, u);
  // speed in his own diameters per second
  const vx = ((p.x - q.x) / step / p.size) * out;
  const vy = ((p.y - q.y) / step / p.size) * out;
  const glance = -smooth(0.26, 0.5, s) + 2 * smooth(0.66, 1.08, s) - smooth(1.18, 1.42, s);
  const limit = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  return {
    ...p,
    logo: 1 - 0.25 * smooth(0.1, 1.2, s) - 0.75 * smooth(0.3, 1, u),
    turn: smooth(0.12, 0.85, u),
    look: glance,
    nod: smooth(LOOK - 0.1, LOOK + 0.3, s) * (1 - smooth(0.55, 0.9, u)),
    lean: limit(vx * 0.05, 0.4),
    tall: 1 - 0.1 * bump(LOOK - 0.3, LOOK + 0.12, s) + limit(vy * 0.022, 0.13),
    trail: { x: limit(-vx * 0.22, 1), y: limit(vy * 0.2, 1) },
    lids: 1 - bump(0.56, 0.7, s) - bump(1.12, 1.27, s),
    landed: s >= ARRIVAL,
  };
}

/**
 * The same way back, `left` of it to go (1 on the floor, 0 home): everything the opening does before
 * it lets go of the logo is folded away, so he ends on it to the pixel, in its shape and its light.
 */
export function flightHome(from: Spot, to: Spot, left: number): Flight {
  const f = flight(from, to, LOOK + FALL * clamp(left) * 0.999);
  const home = 1 - smooth(0, 0.45, left);
  const back = (v: number, rest: number) => v + (rest - v) * home;
  return {
    ...f,
    x: back(f.x, from.x), y: back(f.y, from.y), size: back(f.size, from.size),
    logo: back(f.logo, 1), look: back(f.look, 0), nod: back(f.nod, 0), lean: back(f.lean, 0), tall: back(f.tall, 1), lids: back(f.lids, 1),
    trail: { x: back(f.trail.x, 0), y: back(f.trail.y, 0) },
    landed: false,
  };
}
