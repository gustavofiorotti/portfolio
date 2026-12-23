import { bell, GLASS, hiss, hz, METAL, tone, vary, type Stage } from "./synth";

/** The air tightens just before the sparks: whoever listens knows when not to go. */
export function charge(s: Stage, out: AudioNode, at: number, tall: boolean, lasts: number) {
  const f = tall ? 280 : 440;
  tone(s, out, { at, type: "sawtooth", freq: f, to: f * 2.6, glide: lasts, gain: 0.034, attack: lasts * 0.85, decay: lasts * 0.15 });
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2600, gain: 0.3, attack: lasts * 0.9, decay: 0.05 });
}

export function zap(s: Stage, out: AudioNode, at: number, tall: boolean) {
  hiss(s, out, { at, freq: 5200, to: 1300, q: 0.7, gain: 0.32, attack: 0.001, decay: 0.09 });
  tone(s, out, { at, type: "sawtooth", freq: tall ? 1100 : 1600, to: tall ? 90 : 170, glide: 0.07, gain: 0.13, decay: 0.1 });
  if (tall) tone(s, out, { at, freq: 130, to: 48, glide: 0.16, gain: 0.34, decay: 0.24 });
}

/** The big wall switch: made to be a pleasure to press. On ends higher than off; the circuit answers. */
export function toggle(s: Stage, out: AudioNode, at: number, on: boolean) {
  hiss(s, out, { at, freq: 3200, q: 1.8, gain: 0.3, attack: 0.001, decay: 0.014 }); // the spring lets go
  const t = at + 0.045;
  hiss(s, out, { at: t, freq: on ? 1900 : 1350, q: 1.1, gain: 0.6, attack: 0.001, decay: 0.03 });
  tone(s, out, { at: t, freq: on ? 310 : 230, to: on ? 125 : 84, glide: 0.04, gain: 0.55, attack: 0.001, decay: 0.13 });
  bell(s, out, t, on ? 740 : 494, 0.055, 0.2, METAL);
  (on ? [62, 69, 74] : [69, 64, 57]).forEach((n, i) =>
    tone(s, out, { at: t + 0.05 + i * 0.06, type: "triangle", freq: hz(n), gain: 0.06, attack: 0.012, decay: 0.42 }));
}

/** Thin glass on the floor: each splinter its own note. */
export function shards(s: Stage, out: AudioNode, at: number, amount: number, gain: number) {
  for (let i = 0; i < amount; i++) {
    const late = Math.random() ** 1.7 * 0.55;
    bell(s, out, at + late, vary(2300, 6200), gain * vary(0.3, 1) * (1 - late), vary(0.05, 0.22), GLASS);
  }
}

export function bulb(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, filter: "highpass", freq: 1500, gain: 0.55, attack: 0.001, decay: 0.05 });
  tone(s, out, { at, freq: 420, to: 74, glide: 0.06, gain: 0.5, attack: 0.001, decay: 0.12 });
  shards(s, out, at + 0.05, 7, 0.075);
}

/** The light starts again: a relay, the hum coming up, and the room opens. */
export function lightUp(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 2100, q: 2, gain: 0.35, attack: 0.001, decay: 0.03 });
  tone(s, out, { at, freq: 190, to: 95, glide: 0.04, gain: 0.3, decay: 0.09 });
  for (const [d, len] of [[0.12, 0.05], [0.3, 0.08]]) hiss(s, out, { at: at + d, color: "crackle", filter: "highpass", freq: 1800, gain: 0.5, decay: len });
  [146.8, 220, 329.6, 440, 554.4].forEach((freq, i) =>
    tone(s, out, { at: at + 0.35 + i * 0.09, type: "triangle", freq, gain: 0.055, attack: 0.9, decay: 2.4, detune: vary(-5, 5) }));
}

/**
 * Bobby tears the switch off the wall: the lever snaps, the light stutters (in time with the
 * blackout on screen), dies, and what is left of it hits the floor.
 */
export function breakLight(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1900, q: 1.2, gain: 0.8, attack: 0.001, decay: 0.05 });
  tone(s, out, { at, freq: 240, to: 62, glide: 0.08, gain: 0.7, attack: 0.001, decay: 0.2 });
  bell(s, out, at + 0.01, 610, 0.13, 0.3, METAL);
  hiss(s, out, { at: at + 0.02, freq: 600, to: 1700, q: 5, gain: 0.35, attack: 0.05, decay: 0.12 }); // screws giving in
  for (const d of [0.07, 0.26, 0.4]) {
    hiss(s, out, { at: at + d, color: "crackle", filter: "highpass", freq: 1500, gain: 1.1, attack: 0.002, hold: 0.04, decay: 0.05 });
    tone(s, out, { at: at + d, type: "sawtooth", freq: vary(105, 130), gain: 0.11, attack: 0.002, hold: 0.05, decay: 0.03 });
  }
  bulb(s, out, at + 0.54);
  // the whole house goes down with it
  tone(s, out, { at: at + 0.55, type: "sawtooth", freq: 117, to: 27, glide: 1.3, gain: 0.085, attack: 0.02, decay: 1.4 });
  tone(s, out, { at: at + 0.55, freq: 74, to: 36, glide: 0.9, gain: 0.5, attack: 0.01, decay: 1.5 });
  for (const [d, g] of [[0.76, 1], [0.93, 0.45], [1.02, 0.2]]) {
    hiss(s, out, { at: at + d, freq: 1250, q: 1.3, gain: 0.38 * g, attack: 0.001, decay: 0.04 });
    bell(s, out, at + d, 480 + d * 90, 0.1 * g, 0.14, WOOD_CASE);
  }
}
const WOOD_CASE = [[1, 1, 1], [2.3, 0.5, 0.5], [4.1, 0.3, 0.3]] as const;
