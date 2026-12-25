import { bell, clamp, hiss, hz, tone, WOOD, type Stage } from "./synth";
import { answer, key, ring, stream } from "./terminal";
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
/** The same tune under a cloud: B minor, E minor, G, and A waiting to go home. */
const DUSK = [[47, 54, 62], [52, 55, 59], [43, 55, 62], [45, 52, 61]];
const HOME = [50, 57, 62, 66, 69, 76];

/** Music box: a plucked tooth of steel with a breath of felt before it. */
export function chime(s: Stage, out: AudioNode, at: number, note: number, gain: number, decay = 1.3) {
  const f = hz(note);
  bell(s, out, at, f, gain, decay);
  tone(s, out, { at, freq: f * 1.003, gain: gain * 0.4, attack: 0.012, decay: decay * 0.8 });
  hiss(s, out, { at, freq: Math.min(9000, f * 5), q: 2, gain: gain * 0.35, attack: 0.001, decay: 0.018 });
}

/** A token, found: Enter and the bell on the next note of the tune, then the answer climbs to the same note, higher. */
export function token(s: Stage, out: AudioNode, at: number, count: number) {
  const note = TUNE[(count - 1) % TUNE.length];
  key(s, out, at, 0.2, true);
  ring(s, out, at + 0.012, note, 0.11);
  chime(s, out, at + 0.012, note, 0.12, 1.5);
  const last = stream(s, out, at + 0.24, answer(note + 12, count), 0.095);
  chime(s, out, last, note + 12, 0.055, 1.2);
}

function pad(s: Stage, out: AudioNode, at: number, notes: number[], len: number, gain: number) {
  for (const n of notes) {
    for (const detune of [-5, 5]) {
      tone(s, out, { at, type: "triangle", freq: hz(n), detune, gain, attack: len * 0.35, hold: len * 0.2, decay: len * 0.75 });
    }
  }
}

/**
 * They found each other: the tune is heard whole for the first time, whatever he brought. With no
 * token it is one music box, slow. Each token gives another note a companion and makes it a little
 * quicker, and little by little more hands join in; with all of them it comes around again, as a party.
 */
export function finale(s: Stage, out: AudioNode, at: number, joy: number) {
  const beat = 0.9 - joy * 0.4;
  const party = joy >= 0.999;
  const start = at + 0.4;
  const paired = Math.round(joy * TUNE.length);
  for (let r = 0; r < (party ? 2 : 1); r++) {
    let beats = r * 16;
    TUNE.forEach((n, i) => {
      const t = start + beats * beat;
      chime(s, out, t, n - (joy > 0 ? 0 : 12), 0.13, 1.5 + (1 - joy) * 1.2);
      if (i < paired) chime(s, out, t + 0.012, n - 12, 0.06, 1.2);
      if (r === 1) chime(s, out, t, n + 12, 0.045, 0.7);
      beats += BEATS[i];
    });
  }
  const beats = party ? 32 : 16;
  for (let b = 0; b < beats; b++) {
    const t = start + b * beat;
    // it sets out in the shade and comes home to the light
    const chord = (b < 16 ? DUSK : CHORDS)[Math.floor(b / 4) % 4];
    if (b % 4 === 0) pad(s, out, t, chord, 4 * beat, 0.02 + joy * 0.012);
    // a soft wooden walk under the tune
    if (joy > 0.3) {
      bell(s, out, t, hz(chord[[0, 2, 2, 0][b % 4]] + 12), 0.075, 0.28, WOOD);
      if (joy > 0.45) bell(s, out, t + beat * 0.5, hz(chord[1] + 12), 0.06, 0.24, WOOD);
    }
    if (joy > 0.6) tone(s, out, { at: t, freq: 118, to: 52, glide: 0.06, gain: b % 2 ? 0.14 : 0.28, decay: 0.16 });
    if (joy > 0.8) {
      hiss(s, out, { at: t + beat * 0.5, filter: "highpass", freq: 6000, gain: 0.045, decay: 0.05 });
      if (b % 2) hiss(s, out, { at: t, freq: 1500, q: 0.9, gain: 0.14, attack: 0.002, decay: 0.09 });
    }
  }
  const last = start + beats * beat;
  HOME.slice(0, 3 + Math.round(joy * 3)).forEach((n, i) => chime(s, out, last + i * 0.07, n, 0.12, 3));
  pad(s, out, last, [50, 57, 66], 4, 0.03);
  for (let i = 0; i <= joy * 3; i++) coo(s, out, last + 0.7 + i * 0.3, 0.9 + i * 0.13, 0.26);
}

/** A hidden token calls, for whoever is listening: the very note it will play when found, far away. */
export function call(s: Stage, out: AudioNode, at: number, count: number) {
  const note = TUNE[count % TUNE.length] + 12;
  tone(s, out, { at, freq: hz(note), gain: 0.05, attack: 0.02, decay: 1.1 });
  tone(s, out, { at: at + 0.16, freq: hz(note) * 1.004, gain: 0.03, attack: 0.03, decay: 1.3 });
}

/**
 * A new stretch of the way: a slow chord in the shade and the next piece of the tune. It always
 * breaks off before it gets home; that only happens with Bobby.
 */
export function arrive(s: Stage, out: AudioNode, at: number, place: number) {
  pad(s, out, at, DUSK[place % 4], 9, 0.017);
  piece(place).forEach((n, i) => chime(s, out, at + 2.2 + i * 1.25, n - 12, 0.055 - i * 0.006, 2.8));
}

/** Three notes of the tune, never the ones it ends with. */
export const piece = (n: number) => {
  const from = (n * 3) % 12;
  return TUNE.slice(from, from + 3);
};

/** After the dark has passed there is nothing. Then, one note: somebody is still here. */
export function alone(s: Stage, out: AudioNode, at: number) {
  chime(s, out, at, TUNE[0] - 12, 0.04, 4);
  chime(s, out, at + 2.6, TUNE[1] - 12, 0.028, 4.5);
}

/** Leaves the header and floats down: air that opens and closes, with a few notes falling along. */
export function flight(s: Stage, out: AudioNode, at: number, lasts = 2.2) {
  hiss(s, out, { at, color: "pink", freq: 1700, to: 300, q: 1.1, gain: 0.3, attack: lasts * 0.45, decay: lasts * 0.6 });
  tone(s, out, { at, type: "triangle", freq: 620, to: 185, glide: lasts, gain: 0.05, attack: lasts * 0.4, decay: lasts * 0.65 });
  [86, 83, 81, 78, 76, 74].forEach((n, i) => chime(s, out, at + clamp(i / 6, 0, 1) ** 0.8 * lasts, n, 0.045, 0.9));
}
