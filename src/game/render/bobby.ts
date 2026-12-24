import type { GameView } from "../core/types";
import { BITES, FIX_AT, mouthfuls, RAISED, reunionOf, SAVOUR, toMouth } from "../core/reunion";

export type BobbyPose = {
  x: number;
  hop: number;
  tall: number;
  yaw: number;
  lean: number;
  /** Up (negative) or down with his eyes. */
  gaze: number;
  face: "sad" | "amazed" | "happy";
  /** Both hands, from his middle: the one on our right first. */
  hands: [number, number, number][];
};

const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const arc = (from: number, lasts: number, t: number) => (t > from && t < from + lasts ? Math.sin(((t - from) / lasts) * Math.PI) : 0);

/** How high everyone jumps for joy, by the share of tokens he got: never nothing, the visit alone is worth it. */
export const cheer = (joy: number) => 0.16 + joy * 0.34;

/**
 * Bobby, from his sad corner to the party. `seen`: seconds since he saw Gufi coming. He has no idea
 * anyone would: he freezes, jumps, cannot believe it, and calls him over before Gufi is even there.
 */
export function bobbyAt(view: GameView, seen: number, time: number, still: boolean): BobbyPose {
  const { mood, joy, since } = view.bobby;
  const beat = still ? 0 : 1;
  const breath = Math.sin(time * 1.3) * 0.014 * beat;
  const pair = (x: number, y: number, z: number, wave = 0, speed = 8): [number, number, number][] => [-1, 1].map((side, i) => [side * x, y + Math.sin(time * speed + i * 2.4) * wave * beat, z]);
  const p: BobbyPose = { x: 0, hop: 0, tall: 1 + breath, yaw: -0.3, lean: 0, gaze: 0, face: "happy", hands: pair(0.72, -0.72, 0.62) };

  // turned to the empty bowl, head down
  if (mood === "sad") return { ...p, tall: 0.94 + breath, yaw: -0.45, lean: -0.07, gaze: 0.2, face: "sad" };

  if (mood === "amazed") {
    p.yaw = -0.45 - 0.35 * smooth(0, 0.2, seen);
    p.face = seen < 1.7 ? "amazed" : "happy";
    // looks up, jumps out of his skin, stares with his hands on his mouth...
    p.hop = arc(0.35, 0.45, seen) * 0.75 * beat;
    p.tall += (arc(0.18, 0.18, seen) * -0.16 + arc(0.8, 0.22, seen) * -0.14) * beat;
    p.hands = seen < 0.4 ? pair(0.72, -0.72, 0.62) : seen < 1.7 ? pair(0.3, -0.16, 1, 0.025, 30) : pair(0.86, 0.5, 0.5, 0.26, 11);
    p.lean = -0.1 * smooth(0.9, 1.3, seen);
    p.x = seen > 0.9 && seen < 1.7 ? Math.sin(time * 46) * 0.012 * beat : 0;
    // ...and it is true
    if (seen > 1.7) p.hop = Math.abs(Math.sin((seen - 1.7) * 7)) * 0.24 * beat;
    return p;
  }

  const r = reunionOf(view.tokens.filter((t) => t.taken).length);
  if (mood === "eating") {
    // down for one, up to his mouth with it in both hands, three bites; then head back for all the rest
    const t = since - r.eat;
    const meals = mouthfuls(view.tokens.filter((k) => k.taken).length);
    const now = meals.findLast((m) => t >= m.at) ?? meals[0];
    const u = t - now.at;
    if (!now.held) {
      const swallow = arc(meals[meals.length - 1].at + toMouth(false) + 0.1, 0.4, t);
      return { ...p, tall: 1.06 + Math.sin(time * 22) * 0.03 * beat - swallow * 0.16, lean: 0.12, gaze: -0.3, yaw: -0.25, hands: pair(0.42, 0.02, 0.95, 0.05, 20) };
    }
    const there = toMouth(true);
    // down to the bowl, both hands over his head with it, then to his mouth, three bites
    const up = smooth(0.02, RAISED[0], u) * (1 - smooth(RAISED[1], there, u));
    const eats = smooth(RAISED[1], there, u) * (1 - smooth(there + BITES[2] + 0.1, SAVOUR, u));
    const bite = BITES.reduce((sum, b) => sum + arc(there + b - 0.07, 0.17, u), 0) * beat;
    const to = (low: number, high: number, mouth: number) => low + (high - low) * up + (mouth - low) * eats;
    return {
      ...p, yaw: -0.28, tall: p.tall + up * 0.07 - bite * 0.12, lean: -0.12 * (1 - Math.max(up, eats)) - bite * 0.05, gaze: 0.26 * (1 - Math.max(up, eats)) - 0.34 * up,
      hop: up * Math.abs(Math.sin(u * 12)) * 0.08 * beat,
      hands: [-1, 1].map((side) => [side * to(0.62, 0.3, 0.42), to(-0.62, 1.15, -0.18), to(0.72, 0.75, 1.05)]),
    };
  }
  if (since < r.pour + 0.2) {
    // a hug first: over to him, cheek to cheek, rocking
    const hug = smooth(0, 0.35, since) * (1 - smooth(r.pour - 0.25, r.pour + 0.2, since));
    p.x = -0.22 * hug;
    p.yaw = -0.3 - 0.5 * hug;
    p.lean = (-0.16 + Math.sin(since * 7) * 0.05 * beat) * hug;
    p.hands = pair(0.62, -0.1, 0.72, 0.04, 6);
    return p;
  }
  if (since < r.eat) return { ...p, gaze: 0.24, tall: p.tall + Math.abs(Math.sin(time * 9)) * 0.05 * beat, hands: pair(0.5, -0.25, 0.85, 0.07, 14) };

  // his own piece: he had it all along
  const t = since - r.build;
  if (t > -0.4 && t < 4.2) {
    p.yaw = 0.35 - 1.1 * smooth(FIX_AT[3] - 0.1, FIX_AT[3] + 0.2, t);
    p.gaze = -0.2;
    p.hop = arc(FIX_AT[3] - 0.15, 0.5, t) * 0.5 * beat;
    p.hands = t > FIX_AT[3] - 0.1 && t < FIX_AT[3] + 0.5 ? pair(0.55, 0.95, 0.5) : pair(0.72, -0.2, 0.66, 0.05);
    return p;
  }
  // the party: each token brought makes it a bigger one
  const pace = 3.6 + joy * 2.4;
  const jump = Math.sin(time * pace);
  p.hop = Math.abs(jump) * cheer(joy) * beat;
  p.tall += p.hop * 0.4;
  p.yaw = -0.3 + jump * 0.3 * joy * beat;
  // from a third of them on he spins in the air, one jump in four; with all of them, in two
  const turns = Math.floor((time * pace) / Math.PI);
  if (joy >= 0.34 && turns % (joy > 0.99 ? 2 : 4) === 0) p.yaw += ((time * pace) / Math.PI - turns) * Math.PI * 2 * beat;
  p.hands = pair(0.76 + joy * 0.28, -0.25 + joy * 0.8, 0.5 - joy * 0.2, 0.08 + 0.14 * joy, pace * 2);
  return p;
}
