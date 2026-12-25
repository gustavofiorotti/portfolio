import { BITES, eatTime, mouthfuls, toMouth } from "../core/reunion";
import { hiss, tone, until, vary, type Stage } from "./synth";

type Syllable = { at: number; from: number; top: number; to: number; len: number; gain: number; mouth: number; open?: number };

/** A tiny throat: a buzz through a mouth that opens. Nobody says words here. */
export function say(s: Stage, out: AudioNode, v: Syllable) {
  const osc = s.ctx.createOscillator();
  const wobble = s.ctx.createOscillator();
  const depth = s.ctx.createGain();
  const amp = s.ctx.createGain();
  const end = v.at + v.len;
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(v.from, v.at);
  osc.frequency.exponentialRampToValueAtTime(v.top, v.at + v.len * 0.35);
  osc.frequency.exponentialRampToValueAtTime(v.to, end);
  wobble.frequency.value = vary(6, 8);
  depth.gain.value = v.top * 0.012;
  wobble.connect(depth).connect(osc.frequency);
  amp.gain.setValueAtTime(0.0001, v.at);
  amp.gain.linearRampToValueAtTime(v.gain, v.at + v.len * 0.25);
  amp.gain.exponentialRampToValueAtTime(0.0001, end);
  for (const [ratio, q, level] of [[1, 5, 1], [2.3, 7, 0.4]]) {
    const mouth = s.ctx.createBiquadFilter();
    const g = s.ctx.createGain();
    mouth.type = "bandpass";
    mouth.Q.value = q;
    mouth.frequency.setValueAtTime(v.mouth * ratio * 0.7, v.at);
    mouth.frequency.linearRampToValueAtTime(v.mouth * ratio * (v.open ?? 1), v.at + v.len * 0.4);
    g.gain.value = level;
    osc.connect(mouth).connect(g).connect(amp);
  }
  amp.connect(out);
  until(osc, amp, out);
  for (const o of [osc, wobble]) {
    o.start(v.at);
    o.stop(end + 0.02);
  }
}

/** Gufi sees Bobby tear the light off the wall: breath in, a small "oh!", two heartbeats. */
export function startle(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1500, to: 3200, q: 1.4, gain: 0.13, attack: 0.1, decay: 0.05 });
  say(s, out, { at: at + 0.15, from: 520, top: 1040, to: 760, len: 0.24, gain: 0.55, mouth: 1150 });
  say(s, out, { at: at + 0.43, from: 700, top: 760, to: 560, len: 0.14, gain: 0.22, mouth: 900 });
  for (const [d, g] of [[0.7, 1], [0.88, 0.7], [1.3, 0.8], [1.48, 0.5]]) {
    tone(s, out, { at: at + d, freq: 108, to: 52, glide: 0.08, gain: 0.42 * g, attack: 0.006, decay: 0.15 });
  }
}

/** Bobby pulls with everything he has. */
export function growl(s: Stage, out: AudioNode, at: number) {
  say(s, out, { at, from: 150 * vary(0.95, 1.1), top: 215, to: 185, len: 0.36, gain: 0.5, mouth: 520, open: 1.3 });
}

/** Back at the last safe place: a puff and a soft question. */
export function back(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 500, to: 1300, gain: 0.12, attack: 0.09, decay: 0.2 });
  say(s, out, { at: at + 0.16, from: 440, top: 470, to: 600, len: 0.17, gain: 0.12, mouth: 800 });
}

/** Left alone for a while, Gufi hums to himself. */
export function hum(s: Stage, out: AudioNode, at: number, notes: number[]) {
  notes.forEach((f, i) => say(s, out, { at: at + i * 0.42, from: f * 0.96, top: f, to: f * 0.985, len: 0.4, gain: 0.1, mouth: 560 }));
}

export function strain(s: Stage, out: AudioNode, at: number) {
  say(s, out, { at, from: 330, top: 355, to: 285, len: 0.16, gain: vary(0.07, 0.12), mouth: 620 });
}

/** Bobby is bigger and rounder than Gufi. */
export function coo(s: Stage, out: AudioNode, at: number, lift = 1, gain = 0.4) {
  say(s, out, { at, from: 235 * lift, top: 330 * lift, to: 290 * lift, len: 0.34, gain, mouth: 640 });
}

/** He sees who is coming: his breath stops, a yelp as he jumps, and then he cannot stop calling. */
export function amazed(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at: at + 0.05, freq: 900, to: 2500, q: 1.2, gain: 0.15, attack: 0.2, decay: 0.06 });
  say(s, out, { at: at + 0.36, from: 290, top: 620, to: 470, len: 0.34, gain: 0.5, mouth: 900, open: 1.3 });
  for (const [d, lift] of [[1.72, 1.15], [2.05, 1.32], [2.4, 1.5], [2.95, 1.28], [3.25, 1.6]]) coo(s, out, at + d, lift, 0.3);
}

/** Cheek to cheek: one low and long, one high and small, together. */
export function hug(s: Stage, out: AudioNode, at: number) {
  say(s, out, { at: at + 0.15, from: 250, top: 340, to: 215, len: 1, gain: 0.34, mouth: 560 });
  say(s, out, { at: at + 0.3, from: 560, top: 760, to: 520, len: 0.75, gain: 0.2, mouth: 1000 });
  hiss(s, out, { at, color: "pink", filter: "lowpass", freq: 900, gain: 0.2, attack: 0.05, decay: 0.3 });
}

export function sigh(s: Stage, out: AudioNode, at: number, gain = 0.16) {
  say(s, out, { at, from: 300, top: 290, to: 172, len: 0.85, gain, mouth: 480 });
  hiss(s, out, { at: at + 0.1, freq: 900, to: 420, gain: gain * 0.35, attack: 0.25, decay: 0.6 });
}

/** Bobby eats for as long as the scene lasts: crunch, crunch, gulp, and one happy noise. */
export function munch(s: Stage, out: AudioNode, at: number, tokens: number) {
  const crunch = (t: number, gain: number) => {
    for (let k = 0; k < 3; k++) hiss(s, out, { at: t + k * vary(0.025, 0.04), color: "crackle", freq: vary(1300, 2700), q: 1, gain: (1.5 - k * 0.3) * gain, attack: 0.004, decay: 0.05 });
    tone(s, out, { at: t, freq: 190, to: 120, glide: 0.05, gain: 0.14 * gain, decay: 0.07 });
  };
  mouthfuls(tokens).forEach((m, i) => {
    const t = at + m.at + toMouth(m.held);
    if (m.held) {
      BITES.forEach((b) => crunch(t + b, 1));
      coo(s, out, t + BITES[2] + 0.14, 1.1 + i * 0.08, 0.12);
    } else crunch(t, 0.55);
  });
  // and swallows
  tone(s, out, { at: at + eatTime(tokens) - 0.3, freq: 170, to: 340, glide: 0.09, gain: 0.28, attack: 0.012, decay: 0.12 });
}
