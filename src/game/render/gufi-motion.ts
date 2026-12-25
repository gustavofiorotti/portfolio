import type { GufiView } from "../core/types";
import { ease, pull, spring, type Spring } from "./spring";

/**
 * Gufi has no legs: what gives him weight is the ball itself. He scoots in small hops that follow
 * the ground he covers (never the clock, so he does not skate), leans into the push and back on the
 * brake, stretches on the way up, flattens on landing as hard as he fell, and his fur arrives late.
 */
export type GufiPose = {
  /** Height of the hop above the feet, meters. */
  lift: number;
  /** Vertical scale; the sides swell to keep the volume. */
  tall: Spring;
  /** Tilt in the plane of play, radians: + is forwards for whoever faces right. */
  lean: Spring;
  yaw: number;
  /** Where something has caught his eye (attention.ts); null: he faces where he goes. */
  look: number | null;
  /** Drawn this far from his collision box while he pushes, so his face does not sink into the crate. */
  back: number;
  gait: number;
  /** How the coat trails behind him (world x, y). */
  furX: Spring;
  furY: Spring;
  stillFor: number;
  lastVx: number;
  /** 0..1, and the clock of the tremble. */
  fright: number;
  shiver: number;
  /** Set on the frame of a hop's touch-down or a landing: dust. */
  puff: number;
};

/** Meters per hop: long enough to see each one leave and hit the ground at full speed. */
export const STRIDE = 1.3;
export const SIDE_YAW = 0.8;
/** Share of each hop he spends on the ground, sunk by his own weight, before he leaves it again. */
const CONTACT = 0.34;

/** One hop, `f` 0..1: how high he is (0..1) and how squashed or stretched. */
export function hop(f: number): { up: number; tall: number } {
  if (f < CONTACT) return { up: 0, tall: 1 - 0.15 * Math.sin((f / CONTACT) * Math.PI) };
  const k = (f - CONTACT) / (1 - CONTACT);
  // quick off the ground, a moment at the top, and down
  return { up: Math.sin(k * Math.PI) ** 0.8, tall: 1 + 0.07 * Math.sin(k * Math.PI * 2) };
}

export const newPose = (facing = 1): GufiPose => ({
  lift: 0,
  tall: spring(1),
  lean: spring(0),
  yaw: facing * SIDE_YAW,
  look: null,
  back: 0,
  gait: 0,
  furX: spring(0),
  furY: spring(0),
  stillFor: 0,
  lastVx: 0,
  fright: 0,
  shiver: 0,
  puff: 0,
});

export function movePose(p: GufiPose, g: GufiView, landed: boolean, dt: number, calm: boolean) {
  const speed = Math.abs(g.vx);
  const accel = dt > 0 ? (g.vx - p.lastVx) / dt : 0;
  const starting = g.grounded && Math.abs(p.lastVx) < 0.25 && speed >= 0.25;
  const braking = g.grounded && speed > 0.6 && accel * g.vx < -12;
  p.lastVx = g.vx;
  p.puff = 0;
  p.stillFor = speed < 0.1 && g.grounded ? p.stillFor + dt : 0;

  // gathers himself before the first hop
  if (starting && !g.pushing) {
    p.gait = 0;
    p.tall.velocity -= 2.6;
    p.lean.velocity -= Math.sign(g.vx) * 2.4;
  }
  if (g.grounded && speed > 0.15) {
    const before = Math.floor(p.gait);
    p.gait += (speed * dt) / (g.pushing ? STRIDE * 0.4 : STRIDE);
    if (Math.floor(p.gait) !== before) p.puff = g.pushing ? 0.35 : 0.12 + Math.min(speed, 5) * 0.05;
  } else if (g.grounded) {
    // finish the hop he was in, then rest
    const f = p.gait % 1;
    p.gait = f < 0.02 || f > 0.98 ? 0 : p.gait + Math.min(1 - f, dt * 3);
  }
  const step = hop(p.gait % 1);
  const height = g.pushing ? 0.02 : 0.05 + Math.min(speed, 5) * 0.03;
  // digging his heels in to stop: no hops, he slides low and throws dust
  const up = braking ? 0 : step.up * height;
  p.lift = g.grounded && !calm ? ease(p.lift, up, 45, dt) : ease(p.lift, 0, 14, dt);
  if (braking) p.puff = Math.max(p.puff, 0.22);

  if (landed) {
    // the fall goes into the body: a long drop leaves him flat for a moment
    p.tall.velocity -= Math.min(Math.abs(g.landSpeed), 14) * 1.05;
    p.lean.velocity += g.vx * 0.35;
    p.puff = Math.min(1, Math.abs(g.landSpeed) / 8);
    p.gait = 0;
  }
  const moving = Math.min(1, speed / 2.5);
  const reach = g.grounded ? (braking ? 0.88 : 1 + (step.tall - 1) * moving) : 1 + Math.max(-0.05, Math.min(0.19, Math.abs(g.vy) * 0.022 - 0.03));
  pull(p.tall, g.pushing ? 0.88 + (step.tall - 1) * 0.5 : reach, 190, 13, dt);
  p.tall.value = Math.max(0.55, Math.min(1.3, p.tall.value));

  const push = Math.max(-26, Math.min(26, accel)) * 0.014;
  // rocks with each hop: forwards as he leaves the ground, back as he meets it
  const rock = g.grounded && !calm && !g.pushing ? Math.sin((p.gait % 1) * Math.PI * 2 - 0.6) * 0.07 * moving * Math.sign(g.vx) : 0;
  pull(p.lean, g.pushing ? g.facing * (0.24 + (step.tall - 1) * 0.5) : g.vx * 0.035 + push + rock + (g.grounded ? 0 : g.vx * -g.vy * 0.0045), 105, 11, dt);

  // rests looking half towards us, turns to where he goes
  const side = g.pushing ? 0.62 : p.stillFor > 1.1 ? 0.42 : SIDE_YAW;
  p.yaw = ease(p.yaw, p.look !== null && !g.pushing ? p.look : g.facing * side, p.look !== null ? 7 : 9, dt);

  p.back = ease(p.back, g.pushing ? -g.facing * 0.17 : 0, 16, dt);

  // fright: he shrinks back from what is ahead and shivers
  p.fright = ease(p.fright, g.mood === "scared" && g.grounded ? 1 : 0, g.mood === "scared" ? 16 : 5, dt);
  p.shiver += dt * 58;

  pull(p.furX, Math.max(-1, Math.min(1, -g.vx * 0.15)), 60, 7, dt);
  pull(p.furY, Math.max(-1, Math.min(1, -g.vy * 0.095)), 60, 7, dt);
}

/** What fright adds to the pose: a step back, a tremble and the body drawn in. */
export function frightened(p: GufiPose, facing: number, calm: boolean) {
  const shake = calm ? 0 : Math.sin(p.shiver) * 0.012 + Math.sin(p.shiver * 1.7) * 0.007;
  return { x: p.fright * (shake - facing * 0.07), tall: 1 - p.fright * 0.07, lean: -facing * p.fright * 0.12 };
}
