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
  /** Drawn this far from his collision box while he pushes, so his face does not sink into the crate. */
  back: number;
  gait: number;
  /** How the coat trails behind him (world x, y). */
  furX: Spring;
  furY: Spring;
  stillFor: number;
  lastVx: number;
  /** Set on the frame of a hop's touch-down or a landing: dust. */
  puff: number;
};

/** Meters per hop. */
export const STRIDE = 0.82;
export const SIDE_YAW = 0.8;

export const newPose = (facing = 1): GufiPose => ({
  lift: 0,
  tall: spring(1),
  lean: spring(0),
  yaw: facing * SIDE_YAW,
  back: 0,
  gait: 0,
  furX: spring(0),
  furY: spring(0),
  stillFor: 0,
  lastVx: 0,
  puff: 0,
});

export function movePose(p: GufiPose, g: GufiView, landed: boolean, dt: number, calm: boolean) {
  const speed = Math.abs(g.vx);
  const accel = dt > 0 ? (g.vx - p.lastVx) / dt : 0;
  p.lastVx = g.vx;
  p.puff = 0;
  p.stillFor = speed < 0.1 && g.grounded ? p.stillFor + dt : 0;

  if (g.grounded && speed > 0.15) {
    const before = Math.floor(p.gait);
    p.gait += (speed * dt) / (g.pushing ? STRIDE * 0.6 : STRIDE);
    if (Math.floor(p.gait) !== before) {
      p.tall.velocity -= g.pushing ? 0.7 : 1.5;
      p.puff = g.pushing ? 0.35 : 0.2;
    }
  } else if (g.grounded) {
    // finish the hop he was in, then rest
    const f = p.gait % 1;
    p.gait = f < 0.02 || f > 0.98 ? 0 : p.gait + Math.min(1 - f, dt * 3.5);
  }
  const height = g.pushing ? 0.025 : 0.05 + Math.min(speed, 5) * 0.018;
  p.lift = g.grounded && !calm ? Math.sin((p.gait % 1) * Math.PI) * height : ease(p.lift, 0, 14, dt);

  if (landed) {
    p.tall.velocity -= Math.min(Math.abs(g.landSpeed), 14) * 0.95;
    p.puff = Math.min(1, Math.abs(g.landSpeed) / 9);
    p.gait = 0;
  }
  const reach = g.grounded ? 1 : 1 + Math.max(-0.05, Math.min(0.17, Math.abs(g.vy) * 0.02 - 0.03));
  pull(p.tall, g.pushing ? 0.93 : reach, 260, 17, dt);
  p.tall.value = Math.max(0.55, Math.min(1.3, p.tall.value));

  const push = Math.max(-26, Math.min(26, accel)) * 0.011;
  pull(p.lean, g.pushing ? g.facing * 0.2 : g.vx * 0.035 + push + (g.grounded ? 0 : g.vx * -g.vy * 0.0045), 120, 15, dt);

  // rests looking half towards us, turns to where he goes
  const side = g.pushing ? 0.62 : p.stillFor > 1.1 ? 0.42 : SIDE_YAW;
  p.yaw = ease(p.yaw, g.facing * side, 11, dt);

  p.back = ease(p.back, g.pushing ? -g.facing * 0.17 : 0, 16, dt);

  pull(p.furX, Math.max(-1, Math.min(1, -g.vx * 0.13)), 70, 9, dt);
  pull(p.furY, Math.max(-1, Math.min(1, -g.vy * 0.085)), 70, 9, dt);
}
