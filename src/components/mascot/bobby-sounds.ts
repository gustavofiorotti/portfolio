// The sounds of Bobby being thrown and poked, apart from the scene so the moments can be tested.
import { play } from "@/lib/sound";
import { EGG_GOAL } from "./feelings";
import type { Throw, ThrowMode } from "./throw";

/** He runs home hopping |sin(16 t)| (MascotScene): one foot on the floor at every zero of it. */
const STEP_S = Math.PI / 16;
/** Slower than this (units/s) he was put down, not thrown. */
const THROWN = 3;
/** From here on it is a flight worth a shout. */
const FLIGHT = 9;
/** The charge towards the secret is heard only on its last clicks. */
const TENSE_FROM = EGG_GOAL * 0.6;

export type Heard = { last: ThrowMode; foot: number };
export const createHeard = (): Heard => ({ last: "home", foot: 0 });

/** Every frame, right after the physics and before the scene clears `impact`. */
export function throwSounds(h: Heard, th: Throw, t: number) {
  const before = h.last;
  h.last = th.mode;
  if (before === "held" && th.mode === "flying") {
    const speed = Math.hypot(th.vx, th.vy);
    if (speed > THROWN) play("throw", speed);
    if (speed > FLIGHT) play("woohoo", speed);
  }
  if (th.impact > 0) play("thud", th.impact);
  if (th.mode !== "running") return;
  const foot = Math.floor(t / STEP_S);
  if (foot !== h.foot) play("step");
  h.foot = foot;
}

/** A poke that left him at anger `level`, the `clicks`-th in a row towards the secret. */
export function pokeSounds(level: number, clicks: number) {
  // he blows up: a yelp, with this click or the next ones, would cut his voice
  if (clicks > EGG_GOAL) return;
  if (clicks === EGG_GOAL) return play("complain", 2);
  play("poke", level);
  if (clicks > TENSE_FROM && clicks < EGG_GOAL) play("charge", (clicks - TENSE_FROM) / (EGG_GOAL - TENSE_FROM));
}
