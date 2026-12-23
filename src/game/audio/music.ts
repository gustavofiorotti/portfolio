import type { Joy } from "../core/types";
import { bell, clamp, hiss, hz, tone, WOOD, type Stage } from "./synth";
import { coo } from "./voices";

/**
 * Gufi's tune, written for this game. Every token he picks up plays the next note of it, so the
 * walk slowly spells the song that Bobby hears whole at the end. In D, over the drones of all sections.
 */
export const TUNE = [74, 81, 78, 76, 83, 81, 78, 74, 76, 78, 83, 86, 85, 81, 83, 86];
/** Length of each note, in beats. */
const BEATS = [1, 1, 0.5, 1.5, 1, 1, 0.5, 1.5, 1, 0.5, 0.5, 2, 0.5, 0.5, 1, 2];
/** One chord every four beats. */
const CHORDS = [[50, 57, 66], [47, 54, 62], [43, 55, 62], [45, 57, 64]];
const HOME = [50, 57, 62, 66, 69, 76];

/** Music box: a plucked tooth of steel with a breath of felt before it. */
export function chime(s: Stage, out: AudioNode, at: number, note: number, gain: number, decay = 1.3) {
  const f = hz(note);
  bell(s, out, at, f, gain, decay);
  tone(s, out, { at, freq: f * 1.003, gain: gain * 0.4, attack: 0.012, decay: decay * 0.8 });
  hiss(s, out, { at, freq: Math.min(9000, f * 5), q: 2, gain: gain * 0.35, attack: 0.001, decay: 0.018 });
}

export function token(s: Stage, out: AudioNode, at: number, count: number) {
  const note = TUNE[(count - 1) % TUNE.length];
  tone(s, out, { at, freq: hz(note - 12) * 0.7, to: hz(note - 12), glide: 0.05, gain: 0.13, attack: 0.004, decay: 0.1 });
  chime(s, out, at + 0.03, note, 0.17, 1.5);
  chime(s, out, at + 0.13, note + 12, 0.05, 0.8);
  hiss(s, out, { at: at + 0.05, filter: "highpass", freq: 7000, gain: 0.02, attack: 0.06, decay: 0.35 });
}

function pad(s: Stage, out: AudioNode, at: number, notes: number[], len: number, gain: number) {
  for (const n of notes) {
    for (const detune of [-5, 5]) {
      tone(s, out, { at, type: "triangle", freq: hz(n), detune, gain, attack: len * 0.35, hold: len * 0.2, decay: len * 0.75 });
    }
  }
}

/** Bobby is happy, as much as Gufi could make him. Nothing (company only) is a quiet lullaby; everything is a party. */
export function finale(s: Stage, out: AudioNode, at: number, joy: Joy) {
  const beat = [0.86, 0.66, 0.56, 0.47][joy];
  if (joy === 0) {
    // the first four notes, low and slow, and home
    [62, 69, 66, 64, 62].forEach((n, i) => chime(s, out, at + 0.5 + i * beat, n, 0.13, 2.6));
    pad(s, out, at, [50, 57, 66], 6, 0.03);
    coo(s, out, at + 0.5 + 5.4 * beat, 0.86, 0.22);
    return;
  }
  const rounds = joy === 3 ? 2 : 1;
  const start = at + 0.15;
  for (let r = 0; r < rounds; r++) {
    let beats = r * 16;
    TUNE.forEach((n, i) => {
      const t = start + beats * beat;
      chime(s, out, t, n, 0.13, 1.4);
      if (r === 1) chime(s, out, t, n + 12, 0.045, 0.7);
      beats += BEATS[i];
    });
    CHORDS.forEach((chord, bar) => {
      const t = start + (r * 16 + bar * 4) * beat;
      pad(s, out, t, chord, 4 * beat, 0.022 + joy * 0.004);
      if (joy < 2) return;
      // a soft wooden walk under the tune
      [0, 1, 2, 1, 2, 1, 0, 1].forEach((k, i) => bell(s, out, t + i * beat * 0.5, hz(chord[k] + 12), 0.075, 0.28, WOOD));
      if (joy < 3) return;
      for (let i = 0; i < 4; i++) {
        tone(s, out, { at: t + i * beat, freq: 118, to: 52, glide: 0.06, gain: i % 2 ? 0.16 : 0.32, decay: 0.16 });
        hiss(s, out, { at: t + (i + 0.5) * beat, filter: "highpass", freq: 6000, gain: 0.05, decay: 0.05 });
        if (i % 2) hiss(s, out, { at: t + i * beat, freq: 1500, q: 0.9, gain: 0.16, attack: 0.002, decay: 0.09 });
      }
    });
  }
  const last = start + rounds * 16 * beat;
  HOME.slice(0, 3 + joy).forEach((n, i) => chime(s, out, last + i * 0.07, n, 0.12, 3));
  pad(s, out, last, [50, 57, 66], 4, 0.03);
  for (let i = 0; i <= joy; i++) coo(s, out, last + 0.7 + i * 0.3, 1 + i * 0.12, 0.3);
}

/** Leaves the header and floats down: air that opens and closes, with a few notes falling along. */
export function flight(s: Stage, out: AudioNode, at: number, lasts = 1.6) {
  hiss(s, out, { at, color: "pink", freq: 1700, to: 300, q: 1.1, gain: 0.3, attack: lasts * 0.45, decay: lasts * 0.6 });
  tone(s, out, { at, type: "triangle", freq: 620, to: 185, glide: lasts, gain: 0.05, attack: lasts * 0.4, decay: lasts * 0.65 });
  [86, 83, 81, 78, 76, 74].forEach((n, i) => chime(s, out, at + clamp(i / 6, 0, 1) ** 0.8 * lasts, n, 0.045, 0.9));
}
