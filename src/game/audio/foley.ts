import type { Floor } from "./events";
import { bell, clamp, hiss, METAL, tone, vary, WOOD, type Stage } from "./synth";

/** How each floor answers: the pitch of its body, how dull it is, how loud its grain is. */
const FLOORS: Record<Floor, { body: number; dull: number; grain: number; ring?: "wood" | "metal" }> = {
  "under-page": { body: 128, dull: 1500, grain: 0.5 }, // thick paper over nothing
  "card-depot": { body: 168, dull: 1050, grain: 0.36, ring: "wood" },
  "fuse-room": { body: 104, dull: 2400, grain: 0.3, ring: "metal" },
  "bobby-corner": { body: 112, dull: 620, grain: 0.3 }, // rug
  crate: { body: 205, dull: 900, grain: 0.26, ring: "wood" },
};
const floorOf = (f: Floor) => FLOORS[f] ?? FLOORS["under-page"];

let foot = 1;

/** A small furry body touching the floor: a soft pat, the brush of the coat, the floor answering. */
export function step(s: Stage, out: AudioNode, at: number, floor: Floor, push: boolean) {
  const f = floorOf(floor);
  foot = -foot;
  const body = f.body * (1 + foot * 0.045) * vary(0.95, 1.05);
  const level = (push ? 0.75 : 1) * vary(0.82, 1.08);
  tone(s, out, { at, freq: body * 1.55, to: body * 0.8, glide: 0.05, gain: 0.2 * level, decay: 0.085 });
  hiss(s, out, { at, color: "pink", filter: "lowpass", freq: f.dull * vary(0.85, 1.15), gain: f.grain * 0.42 * level, attack: 0.006, decay: 0.06 });
  hiss(s, out, { at: at + 0.012, freq: 3800, q: 0.6, gain: 0.018 * level, attack: 0.02, decay: 0.07 });
  hiss(s, out, { at, freq: f.dull * 1.25, q: 1.1, gain: f.grain * 0.16 * level, attack: 0.002, decay: 0.03 });
  if (f.ring === "wood") bell(s, out, at, body * 2.4, 0.03 * level, 0.08, WOOD);
  if (f.ring === "metal") bell(s, out, at, 410 * vary(0.97, 1.03), 0.011 * level, 0.22, METAL);
}

export function jump(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 520, to: 1500, q: 0.9, gain: 0.24, attack: 0.03, decay: 0.17 });
  tone(s, out, { at, freq: 150, to: 255, glide: 0.1, gain: 0.17, attack: 0.006, decay: 0.12 });
  // the effort, hardly a voice
  tone(s, out, { at: at + 0.015, type: "triangle", freq: 390 * vary(0.94, 1.07), to: 610, glide: 0.08, gain: 0.034, attack: 0.02, decay: 0.09 });
}

/** The harder he falls the lower, longer and louder. */
export function land(s: Stage, out: AudioNode, at: number, floor: Floor, speed: number) {
  const f = floorOf(floor);
  // an everyday jump lands at 10 m/s: the real weight is kept for the great falls
  const k = clamp(((speed - 1.5) / 14.5) ** 1.6, 0.06, 1);
  const body = f.body * (1 - k * 0.32);
  tone(s, out, { at, freq: body * 1.9, to: body * 0.55, glide: 0.09, gain: 0.2 + k * 0.42, decay: 0.12 + k * 0.17 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 420 + k * 500, gain: 0.25 + k * 0.6, decay: 0.09 + k * 0.12 });
  hiss(s, out, { at, color: "pink", filter: "lowpass", freq: f.dull * 1.3, to: 260, gain: f.grain * (0.35 + k * 0.6), attack: 0.004, decay: 0.1 + k * 0.14 });
  // the coat settles, and a little dust
  hiss(s, out, { at: at + 0.05, freq: 3000, to: 1500, q: 0.5, gain: 0.02 + k * 0.035, attack: 0.04, decay: 0.16 + k * 0.2 });
  if (f.ring) bell(s, out, at, body * (f.ring === "wood" ? 2.2 : 3.1), 0.03 + k * 0.06, 0.12 + k * 0.3, f.ring === "wood" ? WOOD : METAL);
}

/** A big hollow cardboard crate comes down. */
export function boxLand(s: Stage, out: AudioNode, at: number, speed: number) {
  const k = clamp(speed / 12, 0.15, 1);
  tone(s, out, { at, freq: 118, to: 46, glide: 0.14, gain: 0.35 + k * 0.4, decay: 0.2 + k * 0.2 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 700, to: 180, gain: 0.5 + k * 0.6, decay: 0.2 + k * 0.1 });
  bell(s, out, at, 231, 0.09 * k, 0.16, WOOD);
  bell(s, out, at + 0.055, 262, 0.035 * k, 0.1, WOOD);
}

/** The slab gives in: dry fibers snapping. */
export function crack(s: Stage, out: AudioNode, at: number) {
  for (const d of [0, 0.05, 0.13, 0.24, 0.33]) {
    const t = at + d + vary(0, 0.02);
    hiss(s, out, { at: t, freq: vary(900, 2600), q: 3, gain: vary(0.2, 0.4), attack: 0.001, decay: vary(0.02, 0.05) });
    tone(s, out, { at: t, type: "triangle", freq: vary(170, 260), to: 120, glide: 0.05, gain: 0.1, decay: 0.05 });
  }
}

export function crumbled(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1500, to: 500, q: 0.7, gain: 0.42, attack: 0.001, decay: 0.12 });
  hiss(s, out, { at: at + 0.03, color: "pink", filter: "lowpass", freq: 1200, to: 200, gain: 0.4, attack: 0.06, decay: 0.55 });
  tone(s, out, { at, freq: 150, to: 52, glide: 0.4, gain: 0.3, decay: 0.5 });
  for (let i = 0; i < 4; i++) bell(s, out, at + 0.1 + i * vary(0.06, 0.11), vary(320, 720), 0.035, 0.07, WOOD);
}

/** A heavy key the size of a doormat. */
export function plate(s: Stage, out: AudioNode, at: number, down: boolean) {
  const f = down ? 84 : 116;
  tone(s, out, { at, freq: f * 2, to: f, glide: 0.05, gain: down ? 0.5 : 0.24, decay: 0.2 });
  hiss(s, out, { at, freq: down ? 700 : 1100, q: 1.6, gain: 0.32, attack: 0.001, decay: 0.045 });
  bell(s, out, at + 0.03, down ? 196 : 247, 0.07, 0.35, METAL);
}

/** Heavy cloth moved aside. */
export function veil(s: Stage, out: AudioNode, at: number, open: boolean) {
  hiss(s, out, { at, color: "pink", freq: open ? 700 : 1100, to: open ? 1500 : 500, q: 0.6, gain: 0.16, attack: 0.12, decay: 0.3 });
}

/** A lift reaches its stop. */
export function dock(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 170, to: 92, glide: 0.06, gain: 0.24, decay: 0.14 });
  bell(s, out, at, 294, 0.035, 0.3, METAL);
}

export function doorStop(s: Stage, out: AudioNode, at: number, open: boolean) {
  tone(s, out, { at, freq: open ? 150 : 104, to: open ? 80 : 42, glide: 0.1, gain: open ? 0.26 : 0.55, decay: open ? 0.16 : 0.34 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: open ? 700 : 480, gain: open ? 0.4 : 0.8, decay: 0.17 });
  bell(s, out, at, open ? 330 : 172, 0.055, 0.5, METAL);
}
