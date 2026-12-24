import type { Fate } from "../core/types";
import { bell, hiss, tone, vary, WOOD, type Stage } from "./synth";
import { say } from "./voices";

/** Thin as he is, he comes off the floor and goes away on the air, one soft swing after another, further and further down. */
function leaf(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 420, to: 1300, q: 0.8, gain: 0.26, attack: 0.16, decay: 0.16 });
  [[0.5, 0.24], [1.12, 0.2], [1.74, 0.12], [2.3, 0.06]].forEach(([d, g], i) => {
    hiss(s, out, { at: at + d, color: "pink", freq: 560 - i * 60, to: 1150 - i * 130, q: 0.7, gain: g, attack: 0.2, decay: 0.34 });
    // his voice, surprised, a little lower each time
    if (i < 3) say(s, out, { at: at + d + 0.06, from: 620 - i * 90, top: 700 - i * 90, to: 480 - i * 80, len: 0.26, gain: 0.07 - i * 0.02, mouth: 900 });
  });
}

/** Each way to go sounds like itself; the times are the picture's (render/dying.ts). */
export const deaths: Record<Fate, (s: Stage, out: AudioNode, at: number) => void> = {
  /** A cry that gets smaller as he goes down, and the air of the hole. */
  fall(s, out, at) {
    say(s, out, { at, from: 900, top: 1180, to: 300, len: 0.7, gain: 0.36, mouth: 1200, open: 0.6 });
    hiss(s, out, { at: at + 0.04, color: "pink", filter: "lowpass", freq: 2200, to: 130, gain: 0.3, attack: 0.1, decay: 0.7 });
    tone(s, out, { at: at + 0.62, freq: 88, to: 36, glide: 0.2, gain: 0.32, decay: 0.3 });
  },
  /** The mains hold him: a buzz one feels in the teeth, his voice shaking with it, the coat that burns. */
  shock(s, out, at) {
    const held = 1.35;
    hiss(s, out, { at, freq: 5200, to: 1300, q: 0.7, gain: 0.4, attack: 0.001, decay: 0.12 });
    for (const [freq, gain, type] of [[50, 0.3, "sawtooth"], [100, 0.17, "square"], [151, 0.09, "sawtooth"]] as const) {
      tone(s, out, { at, type, freq, to: freq * 0.97, glide: held, gain, attack: 0.02, hold: held - 0.1, decay: 0.07 });
    }
    // three swells of it, each with its spray of snaps
    for (let i = 0; i < 3; i++) {
      const t = at + ((i + 0.12) / 3) * held;
      hiss(s, out, { at: t, color: "crackle", freq: 2900, to: 1700, q: 0.5, gain: 2.1, attack: 0.05, hold: 0.16, decay: 0.2 });
      tone(s, out, { at: t, type: "sawtooth", freq: 1400, to: 210, glide: 0.3, gain: 0.07, attack: 0.04, decay: 0.3 });
    }
    // his voice comes out in pieces
    for (let t = 0.05, i = 0; t < held - 0.08; t += vary(0.075, 0.1), i++) {
      say(s, out, { at: at + t, from: 620, top: vary(800, 1010), to: 560, len: 0.07, gain: 0.3 - i * 0.008, mouth: 1250 });
    }
    // fur on fire: a sizzle that grows, and goes on after the current has let go
    hiss(s, out, { at: at + 0.35, freq: 4300, to: 2500, q: 0.45, gain: 0.11, attack: 0.9, hold: 0.1, decay: 0.8 });
    hiss(s, out, { at: at + 0.6, color: "crackle", filter: "highpass", freq: 1500, gain: 0.7, attack: 0.6, decay: 1 });
    // dropped
    tone(s, out, { at: at + held + 0.19, freq: 170, to: 48, glide: 0.1, gain: 0.55, decay: 0.26 });
    hiss(s, out, { at: at + held + 0.19, color: "brown", filter: "lowpass", freq: 620, gain: 0.6, decay: 0.15 });
    hiss(s, out, { at: at + held + 0.36, color: "crackle", freq: 2300, gain: 0.9, attack: 0.02, decay: 0.12 });
    say(s, out, { at: at + held + 0.48, from: 330, top: 320, to: 170, len: 0.36, gain: 0.09, mouth: 520 });
  },
  /** Under the roller: a squeak pressed out of him, everything in him giving way, and then he is as light as a leaf. */
  crush(s, out, at) {
    say(s, out, { at, from: 760, top: 1500, to: 1250, len: 0.24, gain: 0.36, mouth: 1500, open: 0.5 });
    tone(s, out, { at: at + 0.05, freq: 74, to: 38, glide: 0.4, gain: 0.7, attack: 0.06, decay: 0.5 });
    hiss(s, out, { at: at + 0.06, color: "brown", filter: "lowpass", freq: 380, to: 120, gain: 1, attack: 0.08, decay: 0.45 });
    for (let i = 0; i < 9; i++) {
      const t = at + 0.08 + i * vary(0.026, 0.042);
      hiss(s, out, { at: t, freq: vary(700, 2100), q: 2.4, gain: vary(0.18, 0.36), attack: 0.001, decay: vary(0.02, 0.05) });
      if (i % 3 === 0) bell(s, out, t, vary(180, 300), 0.07, 0.07, WOOD);
    }
    // what air he had left
    hiss(s, out, { at: at + 0.24, freq: 2600, to: 700, q: 2, gain: 0.13, attack: 0.03, decay: 0.32 });
    leaf(s, out, at + 0.5);
  },
  /** Under a box: the thud of all its weight, a squeak cut short, and what gets out from under it, thin. */
  box(s, out, at) {
    tone(s, out, { at, freq: 96, to: 34, glide: 0.16, gain: 0.9, attack: 0.003, decay: 0.42 });
    hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 700, to: 140, gain: 1.1, attack: 0.002, decay: 0.28 });
    say(s, out, { at: at + 0.01, from: 900, top: 1400, to: 700, len: 0.13, gain: 0.34, mouth: 1500, open: 0.4 });
    leaf(s, out, at + 0.75);
  },
  /** Taken by the dark: a breath held, a heart that slows down, and nothing. */
  dark(s, out, at) {
    hiss(s, out, { at, freq: 1500, to: 3000, q: 1.4, gain: 0.13, attack: 0.13, decay: 0.05 });
    say(s, out, { at: at + 0.12, from: 640, top: 700, to: 420, len: 0.3, gain: 0.2, mouth: 900, open: 0.7 });
    hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 90, to: 520, gain: 0.8, attack: 1.1, decay: 0.25 });
    for (const [d, g] of [[0.3, 1], [0.44, 0.7], [0.82, 0.8], [0.97, 0.5]]) {
      tone(s, out, { at: at + d, freq: 104, to: 50, glide: 0.08, gain: 0.4 * g, attack: 0.006, decay: 0.15 });
    }
    tone(s, out, { at: at + 1.2, freq: 60, to: 31, glide: 0.25, gain: 0.5, attack: 0.03, decay: 0.3 });
  },
};
