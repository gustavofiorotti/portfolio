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

/** Light finds its way back by itself: nothing clicks, the room only opens, note by note. */
export function lightUp(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 300, to: 900, q: 0.6, gain: 0.07, attack: 2.2, decay: 3 });
  [146.8, 220, 329.6, 440, 554.4].forEach((freq, i) =>
    tone(s, out, { at: at + 0.2 + i * 0.75, type: "triangle", freq, gain: 0.05, attack: 1.6, decay: 3.4, detune: vary(-5, 5) }));
}

/** Bobby hangs from the switch and pulls: plaster creaks, a screw turns in its hole. */
export function yank(s: Stage, out: AudioNode, at: number) {
  const f = vary(150, 185);
  for (let i = 0; i < 11; i++) {
    const t = at + i * 0.026 + vary(0, 0.008);
    tone(s, out, { at: t, type: "sawtooth", freq: f * (1 + i * 0.055), gain: 0.05 + i * 0.006, attack: 0.002, decay: 0.03 });
    hiss(s, out, { at: t, freq: 1150 + i * 90, q: 4, gain: 0.22, attack: 0.001, decay: 0.022 });
  }
  tone(s, out, { at, freq: 135, to: 74, glide: 0.1, gain: 0.4, decay: 0.16 });
  hiss(s, out, { at: at + 0.3, color: "crackle", freq: 2400, q: 0.8, gain: 0.7, attack: 0.02, decay: 0.3 }); // crumbs of plaster
}

/** The switch comes off the wall: wood and plastic tear, bare wires spit, and it hits the floor. */
export function breakSwitch(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1900, to: 700, q: 0.8, gain: 1, attack: 0.001, decay: 0.09 });
  tone(s, out, { at, freq: 260, to: 55, glide: 0.09, gain: 0.8, attack: 0.001, decay: 0.24 });
  for (const d of [0.02, 0.045, 0.085, 0.12]) hiss(s, out, { at: at + d, freq: vary(1300, 3200), q: 2.5, gain: 0.5, attack: 0.001, decay: 0.03 });
  bell(s, out, at + 0.01, 610, 0.13, 0.35, METAL);
  tone(s, out, { at: at + 0.015, freq: 1250, to: 1420, glide: 0.2, gain: 0.05, decay: 0.32 }); // a spring sings
  for (const [d, len] of [[0.1, 0.12], [0.34, 0.05], [0.52, 0.16], [0.95, 0.04]]) {
    hiss(s, out, { at: at + d, color: "crackle", filter: "highpass", freq: 1500, gain: 1.1, attack: 0.002, hold: len, decay: 0.05 });
    tone(s, out, { at: at + d, type: "sawtooth", freq: vary(105, 130), gain: 0.1, attack: 0.002, hold: len, decay: 0.03 });
  }
  for (const [d, g] of [[0.62, 1], [0.81, 0.5], [0.92, 0.25], [0.98, 0.12]]) {
    hiss(s, out, { at: at + d, freq: 1250, q: 1.3, gain: 0.5 * g, attack: 0.001, decay: 0.04 });
    tone(s, out, { at: at + d, freq: 210, to: 120, glide: 0.04, gain: 0.35 * g, decay: 0.07 });
    bell(s, out, at + d, 480 + d * 90, 0.12 * g, 0.14, PLASTIC);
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

/** The light stutters: call it each time it dips. */
export function flicker(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 1700, gain: 0.7, attack: 0.002, hold: 0.05, decay: 0.05 });
  tone(s, out, { at, type: "sawtooth", freq: vary(108, 124), gain: 0.08, attack: 0.002, hold: 0.06, decay: 0.03 });
}

/** The last light goes, and the whole house with it. What stays is almost nothing. */
export function goDark(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1700, q: 1.5, gain: 0.45, attack: 0.001, decay: 0.03 });
  tone(s, out, { at, type: "sawtooth", freq: 117, to: 27, glide: 1.5, gain: 0.085, attack: 0.01, decay: 1.7 });
  tone(s, out, { at, type: "triangle", freq: 440, to: 62, glide: 1.1, gain: 0.07, attack: 0.01, decay: 1.2 });
  tone(s, out, { at, freq: 74, to: 36, glide: 1, gain: 0.5, attack: 0.008, decay: 1.7 });
}
const PLASTIC = [[1, 1, 1], [2.3, 0.5, 0.5], [4.1, 0.3, 0.3]] as const;
