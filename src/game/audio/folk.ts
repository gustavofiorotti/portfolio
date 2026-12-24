import { bell, clamp, GLASS, hiss, hz, METAL, spot, tone, vary, type Stage } from "./synth";
import { say } from "./voices";

// Who lives in the depot: lost cursors, like moths, and the drafts: Bobbys that were not chosen. Nobody says a word.

/** A cursor beats its little wings: dry ticks, faster and then slower, and a blip like a click. */
export function flutter(s: Stage, out: AudioNode, at: number, scared = false) {
  const beats = scared ? 16 : 9;
  let t = at;
  for (let i = 0; i < beats; i++) {
    const u = i / beats;
    hiss(s, out, { at: t, freq: vary(3300, 4300), q: 2.5, gain: 0.22 * Math.sin((u * 0.9 + 0.1) * Math.PI), attack: 0.003, decay: 0.016 });
    t += (scared ? 0.026 : 0.044) * (1 + Math.abs(u - 0.4)) * vary(0.9, 1.1);
  }
  const f = vary(1500, 1900) * (scared ? 1.3 : 1);
  tone(s, out, { at: t, type: "triangle", freq: f, to: f * (scared ? 1.35 : 0.8), glide: 0.04, gain: 0.03, attack: 0.002, decay: 0.05 });
}

/** Each draft has nearly Bobby's throat (235 Hz, round): one a little higher, one tired, one very small. */
const THROATS = [{ pitch: 290, mouth: 660 }, { pitch: 205, mouth: 500 }, { pitch: 430, mouth: 860 }];
const throat = (who: number) => THROATS[Math.abs(who) % THROATS.length];

/**
 * peek: a question, half hidden. flee: a squeak and small feet going away. `frozen`: seconds it stands there before it runs.
 * help: an effort, and "there!". glad: two notes together.
 */
export type DraftMood = "peek" | "flee" | "help" | "glad";

export function draft(s: Stage, out: AudioNode, at: number, who: number, mood: DraftMood, frozen = 0.14) {
  const { pitch: p, mouth } = throat(who);
  switch (mood) {
    case "peek":
      say(s, out, { at, from: p * 0.9, top: p * 0.95, to: p * 1.28, len: 0.26, gain: 0.2, mouth });
      break;
    case "flee":
      say(s, out, { at, from: p * 1.3, top: p * 1.6, to: p * 1.2, len: 0.12, gain: 0.24, mouth: mouth * 1.2 });
      for (let i = 0; i < 9; i++) {
        const u = i / 9;
        hiss(s, out, { at: at + frozen + i * 0.085, color: "pink", filter: "lowpass", freq: 1300 * (1 - u * 0.6), gain: 0.22 * (1 - u) ** 1.4, attack: 0.003, decay: 0.04 });
      }
      break;
    case "help":
      say(s, out, { at, from: p * 0.8, top: p * 0.86, to: p * 0.7, len: 0.42, gain: 0.22, mouth: mouth * 0.8 });
      say(s, out, { at: at + 0.62, from: p, top: p * 1.34, to: p * 1.3, len: 0.2, gain: 0.24, mouth: mouth * 1.1 });
      break;
    case "glad":
      say(s, out, { at, from: p, top: p * 1.12, to: p * 1.1, len: 0.16, gain: 0.22, mouth });
      say(s, out, { at: at + 0.2, from: p * 1.3, top: p * 1.5, to: p * 1.33, len: 0.26, gain: 0.26, mouth: mouth * 1.15 });
      break;
  }
}

/**
 * The two ends of the wire meet: the light runs back along the cable, from right to left, and the
 * whole depot wakes up lamp by lamp, until it reaches the switch of the page, far up. `lasts`
 * seconds from the spark to the last lamp. The tune of the end plays over it, so it stays below.
 */
export function relight(s: Stage, at: number, lasts: number) {
  const here = spot(s, { pan: 0.4, gain: 0.8, room: 0.4 });
  hiss(s, here, { at, color: "crackle", filter: "highpass", freq: 1600, gain: 1, attack: 0.002, hold: 0.07, decay: 0.08 });
  tone(s, here, { at, freq: 210, to: 92, glide: 0.06, gain: 0.4, decay: 0.16 });

  // the current itself, crossing the room
  const wire = spot(s, { gain: 0.9, room: 0.5 });
  hiss(s, wire, { at: at + 0.1, color: "crackle", freq: 900, to: 3800, q: 0.7, gain: 0.32, attack: lasts * 0.8, decay: lasts * 0.35 });
  [50, 57, 62, 66, 69].forEach((n, i) => {
    const from = at + (lasts * i) / 6;
    tone(s, wire, { at: from, type: "triangle", freq: hz(n), gain: 0.022, attack: lasts * 0.4, hold: Math.max(0.1, lasts * 0.6 - (lasts * i) / 6), decay: 3.5, detune: vary(-5, 5) });
  });

  const lamps = Math.round(clamp(lasts * 2.6, 6, 22));
  const scale = [62, 66, 69, 74, 76, 78, 81, 86];
  for (let i = 0; i < lamps; i++) {
    const u = i / (lamps - 1);
    const out = spot(s, { pan: 0.75 - 1.5 * u, gain: 0.55 + u * 0.3, room: 0.7 });
    const t = at + 0.25 + (lasts - 0.25) * u ** 0.85;
    hiss(s, out, { at: t, freq: 2100, q: 2, gain: 0.2, attack: 0.001, decay: 0.025 });
    bell(s, out, t, 330, 0.02, 0.2, METAL);
    bell(s, out, t + 0.02, hz(scale[Math.min(scale.length - 1, Math.floor(u * scale.length))]), 0.04, 1.2, GLASS);
  }

  // up there the switch of the page goes back on
  const up = spot(s, { pan: -0.5, gain: 0.9, room: 0.8 });
  const end = at + lasts + 0.25;
  hiss(s, up, { at: end, freq: 1900, q: 1.1, gain: 0.5, attack: 0.001, decay: 0.03 });
  tone(s, up, { at: end, freq: 310, to: 125, glide: 0.04, gain: 0.45, attack: 0.001, decay: 0.13 });
  [74, 78, 81, 86, 90].forEach((n, i) => bell(s, up, end + 0.06 + i * 0.05, hz(n), 0.08, 3, GLASS));
}
