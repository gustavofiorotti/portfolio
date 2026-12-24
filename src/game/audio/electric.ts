import { bell, GLASS, hiss, hz, METAL, tone, vary, type Stage } from "./synth";

/** The air tightens just before the sparks: whoever listens knows when not to go. */
export function charge(s: Stage, out: AudioNode, at: number, tall: boolean, lasts: number) {
  const f = tall ? 280 : 440;
  tone(s, out, { at, type: "sawtooth", freq: f, to: f * 2.6, glide: lasts, gain: 0.062, attack: lasts * 0.85, decay: lasts * 0.15 });
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2600, gain: 0.42, attack: lasts * 0.9, decay: 0.05 });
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
function shards(s: Stage, out: AudioNode, at: number, amount: number, gain: number) {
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

/** Light finds its way back by itself: nothing clicks, the room only opens, note by note. */
export function lightUp(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 300, to: 900, q: 0.6, gain: 0.07, attack: 2.2, decay: 3 });
  [146.8, 220, 329.6, 440, 554.4].forEach((freq, i) =>
    tone(s, out, { at: at + 0.2 + i * 0.75, type: "triangle", freq, gain: 0.05, attack: 1.6, decay: 3.4, detune: vary(-5, 5) }));
}

/** Bobby's fist on the switch: the blow, the plaster cracking around it, and the light spitting. */
export function yank(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 165, to: 58, glide: 0.07, gain: 0.7, attack: 0.001, decay: 0.2 });
  hiss(s, out, { at, freq: 1500, to: 600, q: 0.9, gain: 0.6, attack: 0.001, decay: 0.05 });
  bell(s, out, at, 520 * vary(0.95, 1.05), 0.08, 0.16, PLASTIC);
  for (const d of [0.03, 0.055, 0.1, 0.17]) hiss(s, out, { at: at + d + vary(0, 0.01), freq: vary(1200, 2900), q: 3, gain: 0.26, attack: 0.001, decay: 0.03 });
  flicker(s, out, at + 0.03);
  hiss(s, out, { at: at + 0.16, color: "crackle", freq: 2400, q: 0.8, gain: 0.6, attack: 0.02, decay: 0.26 }); // crumbs of plaster
}

/** The same blow on the phone, where he bangs the lamp itself: thick glass that still holds. */
export function clink(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 210, to: 88, glide: 0.05, gain: 0.45, attack: 0.001, decay: 0.12 });
  hiss(s, out, { at, freq: 3600, q: 1, gain: 0.35, attack: 0.001, decay: 0.025 });
  bell(s, out, at, 1180 * vary(0.96, 1.05), 0.13, 0.42, GLASS);
  shards(s, out, at + 0.06, 2, 0.03); // the first crack
  flicker(s, out, at + 0.03);
}

/**
 * The switch comes off the wall: wood and plastic tear, bare wires spit in time with the light
 * (rip.ts, opening.css), until it goes black, and the pieces rain down.
 */
export function breakSwitch(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1900, to: 700, q: 0.8, gain: 1, attack: 0.001, decay: 0.09 });
  tone(s, out, { at, freq: 260, to: 55, glide: 0.09, gain: 0.8, attack: 0.001, decay: 0.24 });
  for (const d of [0.02, 0.045, 0.085, 0.12]) hiss(s, out, { at: at + d, freq: vary(1300, 3200), q: 2.5, gain: 0.5, attack: 0.001, decay: 0.03 });
  bell(s, out, at + 0.01, 610, 0.13, 0.35, METAL);
  tone(s, out, { at: at + 0.015, freq: 1250, to: 1420, glide: 0.2, gain: 0.05, decay: 0.32 }); // a spring sings
  for (const [d, len] of [[0.05, 0.1], [0.42, 0.07], [0.93, 0.1], [1.22, 0.03], [1.41, 0.05]]) {
    hiss(s, out, { at: at + d, color: "crackle", filter: "highpass", freq: 1500, gain: 1.1, attack: 0.002, hold: len, decay: 0.05 });
    tone(s, out, { at: at + d, type: "sawtooth", freq: vary(105, 130), gain: 0.1, attack: 0.002, hold: len, decay: 0.03 });
  }
  // it burst against the wall: the pieces come down one by one, big ones first
  for (let i = 0; i < 9; i++) {
    const t = at + 0.5 + (i / 9) * 0.4 + vary(0, 0.05);
    const g = (1 - i / 12) * vary(0.5, 1);
    hiss(s, out, { at: t, freq: vary(1100, 2600), q: 1.3, gain: 0.4 * g, attack: 0.001, decay: 0.03 });
    bell(s, out, t, vary(430, 980), 0.1 * g, 0.12, PLASTIC);
    if (i < 3) tone(s, out, { at: t, freq: 210, to: 120, glide: 0.04, gain: 0.26 * g, decay: 0.07 });
  }
}

/** On the phone it is the lamp that goes: a big one, with all its glass. */
export function breakLamp(s: Stage, out: AudioNode, at: number) {
  bulb(s, out, at);
  hiss(s, out, { at, freq: 4200, to: 1700, q: 0.5, gain: 0.7, attack: 0.001, decay: 0.16 });
  shards(s, out, at + 0.04, 9, 0.09);
  shards(s, out, at + 0.42, 14, 0.07); // the rest reaches the floor
  bell(s, out, at + 0.02, 520, 0.09, 0.5, METAL);
}

/** One spit of the bare cable. */
export function spit(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: vary(3000, 5200), to: 1500, q: 0.8, gain: 0.3, attack: 0.001, decay: 0.045 });
  tone(s, out, { at, type: "sawtooth", freq: vary(900, 1400), to: 140, glide: 0.03, gain: 0.06, attack: 0.001, decay: 0.045 });
}

/** The light stutters: call it each time it dips. */
export function flicker(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 1700, gain: 0.7, attack: 0.002, hold: 0.05, decay: 0.05 });
  tone(s, out, { at, type: "sawtooth", freq: vary(108, 124), gain: 0.08, attack: 0.002, hold: 0.06, decay: 0.03 });
}

/** One spark gets away from the torn wire: it fizzes down it, a thin voice sliding lower, and is gone. */
export function sparkRuns(s: Stage, out: AudioNode, at: number) {
  spit(s, out, at);
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 3200, gain: 0.8, attack: 0.01, hold: 0.3, decay: 0.3 });
  tone(s, out, { at, type: "triangle", freq: 2900, to: 820, glide: 0.6, gain: 0.07, attack: 0.01, decay: 0.62 });
}

/** The same voice, coming down from far above into the dark: it rings on the floor, once, twice, and goes on glowing. */
export function emberFalls(s: Stage, out: AudioNode, at: number, falls: number) {
  tone(s, out, { at, type: "triangle", freq: 1900, to: 520, glide: falls, gain: 0.08, attack: falls * 0.7, decay: falls * 0.32 });
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2800, gain: 0.45, attack: falls * 0.9, decay: 0.1 });
  const lands = at + falls;
  tone(s, out, { at: lands, freq: 140, to: 62, glide: 0.08, gain: 0.3, attack: 0.001, decay: 0.2 });
  // one drop, and it melts in: a splash, and the floor hissing as it runs out over it
  bell(s, out, lands, 1318.5, 0.12, 0.9, GLASS);
  hiss(s, out, { at: lands, freq: 4600, to: 1500, q: 0.8, gain: 0.26, attack: 0.001, decay: 0.12 });
  hiss(s, out, { at: lands + 0.05, color: "pink", filter: "highpass", freq: 2400, to: 1200, gain: 0.16, attack: 0.2, hold: 0.5, decay: 1.8 });
  hiss(s, out, { at: lands, color: "crackle", filter: "highpass", freq: 2100, gain: 0.3, attack: 0.05, hold: 0.8, decay: 1.6 });
}

/** The last light goes, and the whole house with it. What stays is almost nothing. */
export function goDark(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1700, q: 1.5, gain: 0.45, attack: 0.001, decay: 0.03 });
  tone(s, out, { at, type: "sawtooth", freq: 117, to: 27, glide: 1.5, gain: 0.085, attack: 0.01, decay: 1.7 });
  tone(s, out, { at, type: "triangle", freq: 440, to: 62, glide: 1.1, gain: 0.07, attack: 0.01, decay: 1.2 });
  tone(s, out, { at, freq: 74, to: 36, glide: 1, gain: 0.32, attack: 0.008, decay: 1.7 });
}
const PLASTIC = [[1, 1, 1], [2.3, 0.5, 0.5], [4.1, 0.3, 0.3]] as const;

/** A tube of the sign: it stutters and catches, or goes out with a tick. */
export function tube(s: Stage, out: AudioNode, at: number, on: boolean) {
  if (!on) {
    hiss(s, out, { at, freq: 3100, q: 5, gain: 0.16, attack: 0.001, decay: 0.03 });
    tone(s, out, { at, type: "triangle", freq: 233, gain: 0.05, attack: 0.002, decay: 0.16 });
    return;
  }
  for (const d of [0, 0.05, 0.13]) hiss(s, out, { at: at + d, freq: vary(2500, 3300), q: 4, gain: 0.2, attack: 0.001, decay: 0.022 });
  tone(s, out, { at: at + 0.13, type: "sawtooth", freq: 116.5, gain: 0.035, attack: 0.02, decay: 0.5 });
  tone(s, out, { at: at + 0.13, type: "triangle", freq: 466, gain: 0.03, attack: 0.02, decay: 0.35 });
}
