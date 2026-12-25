import { MathUtils } from "three";

/** `GameView.ending`, 0..1: from the two ends of the cable touching to the light reaching the switch. */
const JOIN = 0.1;
const HOME = 0.9;

export type Return = {
  /** World x the light has got back to: everything to its right is lit. */
  front: number;
  /** How much of the camera has left them to go after the light, 0..1. */
  travel: number;
  /** How far up the cable to the page, 0..1. */
  rise: number;
  /** The ends touching: a flash that dies out. */
  flash: number;
};

/** The light goes back the whole way he came, from Bobby (`to`) to where he landed (`from`). */
export function lightReturns(ending: number, from: number, to: number): Return {
  const k = MathUtils.clamp((ending - JOIN) / (HOME - JOIN), 0, 1);
  // sets out at a walk, for the view to go along with it, gathers speed, holds it, and slows down at the end
  const full = 1 / 0.7;
  const run = k < 0.3 ? 0.1 * full * (k / 0.3) ** 3 : k > 0.8 ? 1 - ((1 - k) ** 2 / 0.4) * full : (k - 0.2) * full;
  return {
    front: to + (from - to) * run,
    travel: MathUtils.smoothstep(k, 0, 0.17),
    rise: MathUtils.smoothstep(ending, HOME, 1),
    flash: ending <= 0 ? 0 : Math.max(0, 1 - ending / JOIN),
  };
}
