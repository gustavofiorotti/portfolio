import { bell, buzz, clamp, GLASS, hiss, hz, METAL, say, tone, vary, WOOD, type Stage } from "./synth";

type Make = (s: Stage, out: AudioNode, at: number, amount: number) => void;
/**
 * `voice`: it comes out of Bobby's one mouth, for this long (s), so it cuts whatever he was saying;
 * `polite`: it waits for its turn instead, and is dropped if he is already busy.
 */
export type Recipe = { gain: number; room: number; voice?: number; polite?: boolean; make: Make };

/** Every sound of the site. All original, made by code. */
export const RECIPES = {
  /** The sounds were turned on: two wooden notes, to show that it worked. */
  on: { gain: 0.8, room: 0.2, make: (s, out, at) => [74, 81].forEach((n, i) => bell(s, out, at + i * 0.11, hz(n), 0.28, 0.32, WOOD)) },

  /** The porcelain key; `on` (1) ends higher than off (0). */
  switch: { gain: 0.9, room: 0.12, make: (s, out, at, on) => {
    hiss(s, out, { at, freq: 3400, q: 1.8, gain: 0.2, attack: 0.001, decay: 0.012 }); // the spring lets go
    const t = at + 0.035;
    hiss(s, out, { at: t, freq: on ? 2300 : 1500, q: 1.1, gain: 0.55, attack: 0.001, decay: 0.026 });
    tone(s, out, { at: t, freq: on ? 360 : 240, to: on ? 170 : 105, glide: 0.035, gain: 0.45, attack: 0.001, decay: 0.09 });
    bell(s, out, t, (on ? 1480 : 1050) * vary(0.985, 1.015), 0.075, 0.09, GLASS);
  } },

  /** Bobby pokes back with a grumble: `level` 1 (hurt) to 4 (furious), lower, longer and rougher. */
  poke: { gain: 1.3, room: 0.08, voice: 0.6, make: (s, out, at, level) => {
    const k = clamp((level - 1) / 3, 0, 1);
    const f = (250 - 125 * k) * vary(0.94, 1.07);
    hiss(s, out, { at, color: "pink", filter: "lowpass", freq: 900, gain: 0.2, attack: 0.004, decay: 0.07 }); // the plush
    const len = 0.15 + 0.17 * k;
    say(s, out, { at: at + 0.02, from: f * 1.1, top: f * (1.35 - 0.2 * k), to: f * 0.72, len, gain: 0.85 - 0.3 * k, mouth: 620 - 120 * k, open: 0.85 });
    if (level >= 3) {
      hiss(s, out, { at: at + 0.03, color: "crackle", filter: "bandpass", freq: 480, q: 0.9, gain: 0.35 * k, attack: 0.03, decay: len });
      say(s, out, { at: at + 0.05 + len * 0.8, from: f * 0.9, top: f, to: f * 0.62, len: 0.16, gain: 0.35, mouth: 460, open: 0.8 });
    }
  } },

  /** Let go at `speed` (units/s): the air he moves. */
  throw: { gain: 1.6, room: 0.1, make: (s, out, at, speed) => {
    const k = clamp(speed / 38, 0.1, 1);
    hiss(s, out, { at, color: "pink", freq: 420 + 300 * k, to: 1100 + 1500 * k, q: 0.9, gain: 0.16 + 0.3 * k, attack: 0.07, decay: 0.16 + 0.2 * k });
  } },

  /** Bobby in the air, having the time of his life: a short "u" and a long "huuu", higher the faster he goes. */
  woohoo: { gain: 0.62, room: 0.2, voice: 0.95, make: (s, out, at, speed) => {
    const k = clamp(speed / 38, 0.2, 1);
    const f = vary(0.95, 1.05) * (1 + 0.18 * k);
    say(s, out, { at: at + 0.04, from: 265 * f, top: 330 * f, to: 300 * f, len: 0.15, gain: 0.5, mouth: 430, hold: 0.5 });
    hiss(s, out, { at: at + 0.18, color: "pink", freq: 900, to: 1300, q: 1.2, gain: 0.12, attack: 0.03, decay: 0.07 }); // the h
    say(s, out, { at: at + 0.21, from: 345 * f, top: 560 * f, to: 390 * f, len: 0.5 + 0.2 * k, gain: 0.6, mouth: 620, peak: 0.4, hold: 0.6 });
  } },

  /** Petted: he hums with his mouth shut, one of three ways, for as long as the strokes go on. */
  coo: { gain: 0.75, room: 0.12, voice: 0.95, polite: true, make: (s, out, at) => {
    const f = vary(0.96, 1.05);
    const hum = (d: number, from: number, top: number, to: number, len: number, open = 0.95) =>
      say(s, out, { at: at + d, from: from * f, top: top * f, to: to * f, len, gain: 0.5, mouth: 360, open, peak: 0.45, hold: 0.55 });
    const way = Math.floor(Math.random() * 3);
    if (way === 0) {
      hum(0, 205, 228, 200, 0.24); // "mm-hmm"
      hum(0.27, 226, 292, 250, 0.42);
    } else if (way === 1) hum(0, 215, 280, 196, 0.75); // "hmmm"
    else {
      hum(0, 240, 262, 236, 0.2); // "hm, aah"
      hum(0.24, 262, 300, 208, 0.55, 1.6);
    }
  } },

  /** One breath asleep: the rattle going in, a little whistle coming out. */
  snore: { gain: 1, room: 0.12, voice: 2.3, polite: true, make: (s, out, at) => {
    const f = vary(0.93, 1.07);
    // a buzz this low is heard as a flutter, which is what a snore is
    say(s, out, { at, from: 40 * f, top: 58 * f, to: 47 * f, len: 1.05, gain: 0.8, mouth: 430, open: 1.25, peak: 0.7, hold: 0.75 });
    hiss(s, out, { at, color: "pink", freq: 480, to: 820, q: 1.1, gain: 0.12, attack: 0.75, decay: 0.3 });
    hiss(s, out, { at: at + 1.3, color: "pink", freq: 900, to: 500, q: 0.9, gain: 0.12, attack: 0.12, decay: 0.75 });
    tone(s, out, { at: at + 1.36, freq: 880 * f, to: 590 * f, glide: 0.7, gain: 0.035, attack: 0.15, decay: 0.6 });
  } },

  /** 404: the light woke him up and he says so, with no words; the second time (2) he has had enough. */
  complain: { gain: 1.1, room: 0.2, voice: 1.1, make: (s, out, at, level) => {
    const mad = level > 1 ? 1 : 0;
    const f = vary(0.96, 1.05) * (1 - 0.14 * mad);
    // [when, from, top, to, how long, mouth]: a mouth that changes shape is what makes it speech
    const said = [[0, 250, 330, 270, 0.17, 760], [0.21, 230, 245, 200, 0.12, 460], [0.35, 235, 265, 205, 0.14, 680], [0.52, 240, 262, 138, 0.34, 520], [0.88, 215, 225, 130, 0.2, 640]];
    for (const [d, from, top, to, len, mouth] of said.slice(0, 4 + mad))
      say(s, out, { at: at + d, from: from * f, top: top * f, to: to * f, len, gain: 0.55 + 0.15 * mad, mouth, open: 1.1, hold: 0.55 });
    if (mad) hiss(s, out, { at: at + 0.5, color: "crackle", freq: 480, q: 0.9, gain: 0.3, attack: 0.05, decay: 0.45 });
  } },

  /** A ball of plush hits something at `speed`. */
  thud: { gain: 0.62, room: 0.14, make: (s, out, at, speed) => {
    const k = clamp(speed / 26, 0.12, 1);
    tone(s, out, { at, freq: 210 - 40 * k, to: 80, glide: 0.07, gain: 0.25 + 0.35 * k, decay: 0.1 + 0.08 * k });
    hiss(s, out, { at, color: "pink", filter: "lowpass", freq: 700 + 500 * k, to: 240, gain: 0.3 + 0.5 * k, attack: 0.004, decay: 0.1 + 0.08 * k });
    hiss(s, out, { at: at + 0.03, freq: 2600, to: 1400, q: 0.5, gain: 0.02 + 0.04 * k, attack: 0.03, decay: 0.16 }); // the coat settles
  } },

  /** One of his little steps running home. */
  step: { gain: 0.7, room: 0.06, make: (s, out, at) => {
    const f = vary(170, 215);
    tone(s, out, { at, freq: f * 1.5, to: f * 0.8, glide: 0.04, gain: 0.26, decay: 0.06 });
    hiss(s, out, { at, color: "pink", filter: "lowpass", freq: vary(1000, 1400), gain: 0.2, attack: 0.004, decay: 0.05 });
  } },

  /** Gufi, the e-mail copied: two happy notes, on his two hops when he makes them (`hops` 1). */
  happy: { gain: 0.8, room: 0.2, make: (s, out, at, hops) => {
    // the tops of the hops in gufi-happy.ts (HOPS × HOP_MS)
    [[0.3, 76], [0.7, 83]].forEach(([d, n], i) => {
      const t = at + (hops ? d : i * 0.13);
      say(s, out, { at: t, from: hz(n - 12) * 0.92, top: hz(n - 12), to: hz(n - 12) * 0.98, len: 0.15, gain: 0.16, mouth: 1200 });
      bell(s, out, t, hz(n), 0.17, 0.42, WOOD);
      if (hops) tone(s, out, { at: t + 0.2, freq: 190, to: 105, glide: 0.05, gain: 0.16, decay: 0.07 });
    });
  } },

  /** 20 s alone: a long breath in, a longer one out. */
  yawn: { gain: 0.72, room: 0.15, voice: 1.4, make: (s, out, at) => {
    hiss(s, out, { at, color: "pink", freq: 600, to: 1300, q: 1.2, gain: 0.12, attack: 0.4, decay: 0.12 });
    say(s, out, { at: at + 0.45, from: 250, top: 330, to: 150, len: 0.95, gain: 0.42, mouth: 520, open: 1.6 });
  } },

  /** "Huh?!" */
  wake: { gain: 1.7, room: 0.1, voice: 0.3, make: (s, out, at) => {
    hiss(s, out, { at, freq: 1500, to: 2600, q: 1.2, gain: 0.08, attack: 0.05, decay: 0.04 });
    say(s, out, { at: at + 0.07, from: 230, top: 400, to: 520, len: 0.2, gain: 0.5, mouth: 760, open: 1.4 });
  } },

  /** 404: the lamp's bulb taking, on the three times it comes on (BULB_STEPS in light-catch.ts). */
  bulb: { gain: 1.4, room: 0.2, make: (s, out, at) => [0, 0.2, 0.44].forEach((d, i) => {
    bell(s, out, at + d, 2350 + i * 160, 0.05, 0.12, GLASS);
    hiss(s, out, { at: at + d, color: "crackle", filter: "highpass", freq: 2400, gain: 0.2, attack: 0.002, decay: 0.05 });
  }) },

  /** 404: Bobby's hand on the switch, a pat (0) or the slam (1) that brings the 4 down. */
  slap: { gain: 0.7, room: 0.25, make: (s, out, at, slam) => {
    hiss(s, out, { at, freq: 1500, to: 700, q: 0.7, gain: 0.2 + 0.4 * slam, attack: 0.001, decay: 0.05 });
    tone(s, out, { at, freq: 190, to: 70, glide: 0.06, gain: 0.2 + 0.4 * slam, decay: 0.09 + 0.1 * slam });
    if (slam) bell(s, out, at + 0.01, 320, 0.05, 0.3, METAL); // the plate rattles
  } },

  /** 404: the 4 loses its footing on the sign. */
  sway: { gain: 1, room: 0.3, make: (s, out, at) => {
    [[0, 392], [0.09, 370]].forEach(([d, f]) => bell(s, out, at + d, f, 0.11, 0.35, METAL));
    hiss(s, out, { at: at + 0.14, color: "pink", freq: 500, to: 1500, q: 0.9, gain: 0.12, attack: 0.5, decay: 0.15 }); // the drop
  } },

  /** 404: `count` letters of the address knocked out of line. */
  letters: { gain: 1.1, room: 0.25, make: (s, out, at, count) => {
    for (let i = 0; i < clamp(count, 1, 7); i++) bell(s, out, at + i * vary(0.028, 0.05), hz([86, 81, 88, 79, 84, 76, 83][i]) * vary(0.99, 1.01), 0.08, 0.16, GLASS);
  } },

  /** 404: the 4 on the floor, hollow sheet metal; again, small, on its bounce. */
  clang: { gain: 0.62, room: 0.35, make: (s, out, at, k) => {
    tone(s, out, { at, freq: 170, to: 62, glide: 0.09, gain: 0.5 * k, decay: 0.2 });
    hiss(s, out, { at, freq: 1700, to: 600, q: 0.6, gain: 0.4 * k, attack: 0.001, decay: 0.08 });
    bell(s, out, at, k < 1 ? 262 : 233, 0.16 * k, 0.6, METAL);
  } },

  /** 404: a digit of the sign fails: a drop (1) or a sag (less). */
  led: { gain: 1, room: 0.1, make: (s, out, at, k) => {
    hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2200, gain: 0.5 * k, attack: 0.001, decay: 0.07 });
    hiss(s, out, { at, freq: vary(3000, 4200), q: 2, gain: 0.16 * k, attack: 0.001, decay: 0.012 });
    tone(s, out, { at, type: "sawtooth", freq: 120, gain: 0.03 * k, attack: 0.004, decay: 0.09 });
  } },

  /** 404: the sign's current failing for `seconds`, while a digit drops out. */
  neon: { gain: 1.6, room: 0.12, make: (s, out, at, seconds) => {
    const len = clamp(seconds, 0.3, 2);
    buzz(s, out, { at, len, gain: 0.16 });
    hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2600, gain: 0.12, attack: len * 0.5, decay: len * 0.5 });
  } },

  /** 404: the flashlight of a phone's camera: the button, and the lamp charging. */
  flash: { gain: 1, room: 0.08, make: (s, out, at) => {
    hiss(s, out, { at, freq: 3600, q: 1.6, gain: 0.3, attack: 0.001, decay: 0.014 });
    hiss(s, out, { at: at + 0.045, freq: 2100, q: 1.4, gain: 0.45, attack: 0.001, decay: 0.022 });
    tone(s, out, { at: at + 0.045, freq: 520, to: 300, glide: 0.02, gain: 0.2, attack: 0.001, decay: 0.03 });
    tone(s, out, { at: at + 0.06, freq: 1900, to: 4600, glide: 0.2, gain: 0.03, attack: 0.05, decay: 0.2 });
  } },

  /** The download button coming off "Ver currículo": it stretches, lets go and settles (resume.css, 0.42 s). */
  detach: { gain: 0.8, room: 0.08, make: (s, out, at) => {
    tone(s, out, { at, freq: 210, to: 520, glide: 0.13, gain: 0.2, attack: 0.05, decay: 0.12 });
    tone(s, out, { at: at + 0.14, freq: 900, to: 430, glide: 0.035, gain: 0.26, attack: 0.001, decay: 0.06 });
    hiss(s, out, { at: at + 0.14, freq: 1900, q: 1.2, gain: 0.14, attack: 0.001, decay: 0.02 });
    bell(s, out, at + 0.3, 660, 0.07, 0.14, WOOD);
  } },

  /** Any button of the site, one notch; the projects' counter, `count` notches of a wheel while the number rolls. */
  tick: { gain: 1, room: 0.05, make: (s, out, at, count) => {
    for (let i = 0; i < clamp(count, 1, 4); i++) {
      const t = at + i * (0.05 + i * 0.012); // it slows down as it arrives
      hiss(s, out, { at: t, freq: 2700, q: 2.4, gain: 0.3, attack: 0.001, decay: 0.012 });
      tone(s, out, { at: t, freq: 820 * vary(0.97, 1.03), to: 520, glide: 0.015, gain: 0.16, attack: 0.001, decay: 0.025 });
    }
  } },

  /** The résumé opens: a sheet lifted and laid down. */
  paper: { gain: 1.1, room: 0.08, make: (s, out, at) => {
    hiss(s, out, { at, freq: 2200, to: 4800, q: 0.6, gain: 0.2, attack: 0.09, decay: 0.12 });
    hiss(s, out, { at: at + 0.02, color: "crackle", freq: 3600, q: 0.6, gain: 0.3, attack: 0.05, decay: 0.2 });
    hiss(s, out, { at: at + 0.23, color: "pink", freq: 1500, to: 700, q: 0.6, gain: 0.22, attack: 0.015, decay: 0.11 });
  } },

  /** The last clicks before the secret: `k` (0…1) of the way, tenser each time. */
  charge: { gain: 1.1, room: 0.12, make: (s, out, at, k) => {
    const f = 150 + 330 * k;
    tone(s, out, { at: at + 0.04, type: "sawtooth", freq: f, to: f * (1.15 + 0.5 * k), glide: 0.38, gain: 0.05 + 0.05 * k, attack: 0.25, decay: 0.16 });
    hiss(s, out, { at: at + 0.04, color: "crackle", filter: "highpass", freq: 2400, gain: 0.15 + 0.4 * k, attack: 0.28, decay: 0.12 });
  } },

  /** The secret is out: the charge lets go. */
  hatch: { gain: 0.8, room: 0.3, make: (s, out, at) => {
    hiss(s, out, { at, freq: 5200, to: 1300, q: 0.7, gain: 0.3, attack: 0.001, decay: 0.1 });
    tone(s, out, { at, type: "sawtooth", freq: 1100, to: 90, glide: 0.09, gain: 0.13, decay: 0.13 });
    tone(s, out, { at, freq: 150, to: 60, glide: 0.16, gain: 0.35, decay: 0.24 });
    [62, 69, 74, 81].forEach((n, i) => bell(s, out, at + 0.14 + i * 0.07, hz(n), 0.12, 0.5, GLASS));
  } },
} satisfies Record<string, Recipe>;

export type Sound = keyof typeof RECIPES;
