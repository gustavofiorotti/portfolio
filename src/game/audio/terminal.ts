import { bell, hiss, hz, tone, vary, WOOD, type Stage } from "./synth";

/**
 * What a token sounds like: Enter goes down, the bell of the terminal rings, and an answer comes in,
 * in clumps, the way text does. All of it made here; it quotes the gestures, not anybody's recording.
 */

/** D major without the notes that rub: any run of these sits over every place of the game. */
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98];
/** Seconds of each piece after the first: two at once, a breath, three, a breath... */
const CLUMPS = [0, 0.045, 0.13, 0.17, 0.21, 0.32, 0.36, 0.45];

/** The notes of the answer: they climb to `top`, and each token found makes it longer, from 4 to 7. */
export function answer(top: number, count: number) {
  const below = SCALE.filter((n) => n < top);
  const many = Math.min(7, 4 + Math.floor((count - 1) / 3));
  return [...below.slice(-(many - 1)), top];
}

/** A key: the cap lands on the plate. `heavy`: the big one, Enter. */
export function key(s: Stage, out: AudioNode, at: number, gain: number, heavy = false) {
  hiss(s, out, { at, freq: vary(2900, 3700), q: 1.3, gain: gain * 0.9, attack: 0.001, decay: heavy ? 0.026 : 0.014 });
  bell(s, out, at + 0.002, heavy ? 190 : vary(330, 400), gain * (heavy ? 1 : 0.4), heavy ? 0.07 : 0.03, WOOD);
  // the spring brings it back
  if (heavy) hiss(s, out, { at: at + 0.075, freq: 4300, q: 1.6, gain: gain * 0.3, attack: 0.001, decay: 0.012 });
}

/** The bell of a terminal, kept round: a flat beep that stops short, with a hint of the old square wave. */
export function ring(s: Stage, out: AudioNode, at: number, note: number, gain: number) {
  tone(s, out, { at, type: "triangle", freq: hz(note), gain, attack: 0.003, hold: 0.07, decay: 0.12 });
  tone(s, out, { at, type: "square", freq: hz(note), gain: gain * 0.13, attack: 0.003, hold: 0.06, decay: 0.05 });
}

/** The answer comes in: a small blip and a tick for each piece. Returns when the last one lands. */
export function stream(s: Stage, out: AudioNode, at: number, notes: number[], gain: number) {
  const from = CLUMPS.length - notes.length - 1;
  notes.forEach((n, i) => {
    const t = at + CLUMPS[from + i] - CLUMPS[from];
    tone(s, out, { at: t, type: "triangle", freq: hz(n), gain: gain * (0.6 + (0.4 * i) / notes.length), attack: 0.002, hold: 0.015, decay: 0.09 });
    key(s, out, t, gain * 0.4);
  });
  return at + CLUMPS[from + notes.length - 1] - CLUMPS[from];
}
