import type { Section, Theme } from "../core/types";
import { chime, piece } from "./music";
import { bell, GLASS, hiss, hz, METAL, tone, vary, WOOD, type Stage } from "./synth";

// What each place sounds like when nothing happens. How it is played is in ambience.ts.

export type Bed = {
  /** Drone: note, volume, wave. Two slightly different voices each. */
  drone: [note: number, gain: number, type?: OscillatorType][];
  /** The same voices on another chord. It changes only while the drone sleeps. */
  other: number[];
  /** Lid over the drone: how bright the place is, Hz. */
  lid: number;
  air: { freq: number; q: number; gain: number };
  hum?: number;
  /** Something small happens somewhere, every so many seconds. */
  every: [from: number, to: number];
  detail: (s: Stage, out: AudioNode, at: number) => void;
};

const drip = (s: Stage, out: AudioNode, at: number) =>
  chime(s, out, at, [81, 86, 88, 93, 85][Math.floor(Math.random() * 5)], 0.035, 2.4);

const creak = (s: Stage, out: AudioNode, at: number) => {
  const f = vary(170, 260);
  for (let i = 0; i < 9; i++) {
    const t = at + i * 0.045 + (i / 9) ** 2 * 0.15;
    tone(s, out, { at: t, type: "sawtooth", freq: f * (1 + i * 0.028), gain: 0.018, attack: 0.004, decay: 0.035 });
    hiss(s, out, { at: t, freq: f * 5, q: 6, gain: 0.05, decay: 0.03 });
  }
};

/** By the id of the stretch when it has its own; otherwise by its theme. */
const BEDS: Record<Theme | "unknown", Bed> & Partial<Record<string, Bed>> = {
  // the back of the page: hollow, blue, something glints far up
  "under-page": {
    drone: [[38, 0.0156], [45, 0.018, "triangle"], [52, 0.02, "triangle"], [57, 0.0186, "triangle"]],
    other: [35, 47, 54, 61],
    lid: 620,
    air: { freq: 420, q: 0.7, gain: 0.055 },
    every: [5, 19],
    detail: (s, out, at) => {
      if (Math.random() < 0.7) drip(s, out, at);
      else hiss(s, out, { at, color: "pink", freq: 2600, to: 1500, q: 0.7, gain: 0.04, attack: 0.35, decay: 0.7 }); // a sheet settles
    },
  },
  // tall stacks on rails: wood, dust, weight overhead
  "card-depot": {
    drone: [[35, 0.0156], [42, 0.0104, "triangle"], [50, 0.022, "triangle"], [57, 0.0186, "triangle"]],
    other: [43, 47, 54, 59],
    lid: 540,
    air: { freq: 300, q: 0.8, gain: 0.061 },
    every: [6, 20],
    detail: (s, out, at) => {
      const r = Math.random();
      if (r < 0.4) creak(s, out, at);
      else if (r < 0.7) [0, 0.21, 0.34].forEach((d) => bell(s, out, at + d, vary(520, 560), 0.028 - d * 0.04, 0.5, METAL));
      else bell(s, out, at, hz([62, 66, 69, 73][Math.floor(Math.random() * 4)]), 0.055, 0.7, WOOD);
    },
  },
  // alive, badly: mains hum with an uneasy fourth, relays ticking
  "fuse-room": {
    drone: [[38, 0.013], [45, 0.01, "sawtooth"], [52, 0.012, "triangle"], [56, 0.0161, "triangle"]],
    other: [40, 47, 50, 57],
    lid: 460,
    air: { freq: 900, q: 0.6, gain: 0.025 },
    hum: 73.4,
    every: [3, 13],
    detail: (s, out, at) => {
      if (Math.random() < 0.65) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) hiss(s, out, { at: at + i * 0.11, freq: 2700, q: 5, gain: 0.13, attack: 0.001, decay: 0.018 });
      } else hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2500, gain: 0.16, attack: 0.02, hold: vary(0.05, 0.25), decay: 0.06 });
    },
  },
  // warm, small, close: pieces of the tune, as if remembered
  "bobby-corner": {
    drone: [[50, 0.03, "triangle"], [57, 0.031, "triangle"], [62, 0.0186], [66, 0.0198, "triangle"], [73, 0.004]],
    other: [43, 55, 62, 66, 74],
    lid: 950,
    air: { freq: 260, q: 0.6, gain: 0.028 },
    every: [5, 12],
    detail: (s, out, at) => {
      piece(Math.floor(Math.random() * 4)).forEach((n, i) => chime(s, out, at + i * 0.46, n - 12, 0.05, 1.7));
    },
  },
  // cards hanging over nothing: thin, high, everything about to give
  narrow: {
    drone: [[42, 0.012], [54, 0.034, "triangle"], [57, 0.024, "triangle"], [61, 0.012, "triangle"]],
    other: [40, 52, 59, 62],
    lid: 700,
    air: { freq: 760, q: 1.4, gain: 0.05 },
    every: [5, 15],
    detail: (s, out, at) => {
      if (Math.random() < 0.6) creak(s, out, at);
      else [0, 0.5, 0.86].forEach((d) => bell(s, out, at + d, vary(690, 720), 0.016 - d * 0.01, 1.1, METAL)); // a rail swings
    },
  },
  // pipes: hollow, something knocks far inside them
  rollers: {
    drone: [[40, 0.016], [47, 0.018, "triangle"], [55, 0.03, "triangle"], [59, 0.014, "triangle"]],
    other: [43, 50, 54, 62],
    lid: 480,
    air: { freq: 210, q: 3.2, gain: 0.11 },
    every: [5, 16],
    detail: (s, out, at) => {
      const f = vary(180, 240);
      const knocks = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < knocks; i++) bell(s, out, at + i * vary(0.24, 0.4), f, 0.05 / (1 + i * 0.6), 0.7, METAL);
    },
  },
  // the well: very tall, and almost empty
  well: {
    drone: [[35, 0.02], [42, 0.016], [59, 0.016, "triangle"], [66, 0.008]],
    other: [33, 45, 57, 64],
    lid: 520,
    air: { freq: 260, q: 1.8, gain: 0.08 },
    every: [7, 21],
    detail: (s, out, at) => {
      // a drop, and its answers from the walls
      const f = vary(900, 1300);
      [0, 0.38, 0.8].forEach((d, i) => tone(s, out, { at: at + d, freq: f * 1.4, to: f, glide: 0.03, gain: 0.05 / (1 + i * 1.5), attack: 0.002, decay: 0.12 }));
    },
  },
  // old switches by the dozen: hardly any drone, small lives of their own
  circuits: {
    drone: [[45, 0.012, "triangle"], [52, 0.022, "triangle"], [57, 0.016, "triangle"]],
    other: [43, 50, 59],
    lid: 640,
    air: { freq: 1100, q: 0.8, gain: 0.018 },
    hum: 49,
    every: [3, 12],
    detail: (s, out, at) => {
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const t = at + i * vary(0.17, 0.3);
        hiss(s, out, { at: t, freq: 1700, q: 2.2, gain: 0.12, attack: 0.001, decay: 0.022 });
        bell(s, out, t, hz([62, 66, 69, 71][Math.floor(Math.random() * 4)]), 0.022, 0.6, METAL);
      }
    },
  },
  // the way down: the same tall dark as the well, seen from the other side, with sand running somewhere
  descent: {
    drone: [[33, 0.018], [45, 0.014, "triangle"], [52, 0.022, "triangle"], [60, 0.01, "triangle"]],
    other: [38, 50, 57, 65],
    lid: 440,
    air: { freq: 340, q: 1.3, gain: 0.06 },
    every: [6, 18],
    detail: (s, out, at) => {
      hiss(s, out, { at, color: "crackle", freq: 2300, to: 1200, q: 0.8, gain: 0.16, attack: 0.3, hold: vary(0.3, 1), decay: 0.9 });
      if (Math.random() < 0.4) bell(s, out, at + 1.4, vary(210, 260), 0.03, 0.8, METAL);
    },
  },
  // the glass hall: high, clear, and the whole of it rings a little by itself
  "glass-hall": {
    drone: [[50, 0.018, "triangle"], [57, 0.02, "triangle"], [64, 0.014], [69, 0.009]],
    other: [47, 54, 62, 66],
    lid: 1100,
    air: { freq: 760, q: 0.6, gain: 0.04 },
    every: [5, 15],
    detail: (s, out, at) => {
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) bell(s, out, at + i * vary(0.2, 0.5), hz([74, 78, 81, 85, 88][Math.floor(Math.random() * 5)]), 0.02, 1.8, GLASS);
    },
  },
  // the sign: one transformer for all of it, and it is not well
  neon: {
    drone: [[34, 0.02], [41, 0.014, "triangle"], [46, 0.01, "triangle"]],
    other: [33, 40, 48],
    lid: 420,
    air: { freq: 260, q: 1, gain: 0.03 },
    hum: 116.5,
    every: [3, 9],
    detail: (s, out, at) => hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2600, gain: 0.09, attack: 0.01, hold: vary(0.03, 0.18), decay: 0.05 }),
  },
  // ducts: warm machines that still breathe
  ducts: {
    drone: [[43, 0.018], [50, 0.026, "triangle"], [59, 0.022, "triangle"], [62, 0.012, "triangle"]],
    other: [38, 54, 57, 64],
    lid: 760,
    air: { freq: 520, q: 0.7, gain: 0.07 },
    every: [6, 14],
    detail: (s, out, at) => {
      hiss(s, out, { at, color: "pink", freq: 340, to: 620, q: 0.9, gain: 0.12, attack: 1.3, decay: 1.1 });
      hiss(s, out, { at: at + 2.7, color: "pink", freq: 520, to: 260, q: 0.9, gain: 0.09, attack: 0.7, decay: 1.9 });
    },
  },
  // the last light is going: a held breath
  dark: {
    drone: [[38, 0.018], [44, 0.01, "triangle"], [50, 0.012, "triangle"]],
    other: [37, 45, 49],
    lid: 380,
    air: { freq: 300, q: 1.2, gain: 0.05 },
    every: [5, 12],
    detail: (s, out, at) => hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2100, gain: 0.12, attack: 0.02, hold: vary(0.05, 0.3), decay: 0.1 }),
  },
  // after it all: nearly nothing, and pieces of the tune far away
  quiet: {
    drone: [[50, 0.014, "triangle"], [57, 0.013, "triangle"], [64, 0.007]],
    other: [47, 54, 62],
    lid: 560,
    air: { freq: 320, q: 0.8, gain: 0.03 },
    every: [9, 22],
    detail: (s, out, at) => piece(Math.floor(Math.random() * 4)).slice(0, 2).forEach((n, i) => chime(s, out, at + i * 0.9, n - 12, 0.03, 3)),
  },
  unknown: {
    drone: [[38, 0.0156], [45, 0.016, "triangle"], [52, 0.018, "triangle"]],
    other: [43, 50, 57],
    lid: 560,
    air: { freq: 380, q: 0.7, gain: 0.050 },
    every: [6, 18],
    detail: drip,
  },
};

export const bedOf = (s: Section): Bed => BEDS[s.id] ?? BEDS[s.theme] ?? BEDS.unknown;
