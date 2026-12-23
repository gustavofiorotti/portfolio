import type { LevelData, Theme } from "../core/types";
import { chime, TUNE } from "./music";
import { bell, clamp, Dial, hiss, hz, METAL, spot, tone, vary, WOOD, type Stage } from "./synth";

type Bed = {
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

const BEDS: Record<Theme | "unknown", Bed> = {
  // the back of the page: hollow, blue, something glints far up
  "under-page": {
    drone: [[38, 0.0156], [45, 0.018, "triangle"], [52, 0.02, "triangle"], [57, 0.0186, "triangle"]],
    other: [35, 47, 54, 61],
    lid: 620,
    air: { freq: 420, q: 0.7, gain: 0.055 },
    every: [4, 13],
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
    every: [5, 14],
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
    every: [2.5, 9],
    detail: (s, out, at) => {
      if (Math.random() < 0.65) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) hiss(s, out, { at: at + i * 0.11, freq: 2700, q: 5, gain: 0.13, attack: 0.001, decay: 0.018 });
      } else hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2500, gain: 0.16, attack: 0.02, hold: vary(0.05, 0.25), decay: 0.06 });
    },
  },
  // warm, small, close: pieces of the tune, as if remembered
  "bobby-corner": {
    drone: [[50, 0.03, "triangle"], [57, 0.031, "triangle"], [62, 0.0186], [66, 0.0198, "triangle"], [73, 0.0074]],
    other: [43, 55, 62, 66, 74],
    lid: 950,
    air: { freq: 260, q: 0.6, gain: 0.028 },
    every: [4, 8],
    detail: (s, out, at) => {
      const from = Math.floor(Math.random() * 4) * 4;
      TUNE.slice(from, from + 2 + Math.floor(Math.random() * 2)).forEach((n, i) => chime(s, out, at + i * 0.46, n - 12, 0.05, 1.7));
    },
  },
  unknown: {
    drone: [[38, 0.0156], [45, 0.016, "triangle"], [52, 0.018, "triangle"]],
    other: [43, 50, 57],
    lid: 560,
    air: { freq: 380, q: 0.7, gain: 0.050 },
    every: [5, 13],
    detail: drip,
  },
};

function playBed(s: Stage, out: AudioNode, bed: Bed) {
  const { ctx } = s;
  const level = ctx.createGain();
  const lid = ctx.createBiquadFilter();
  const send = ctx.createGain();
  const running: AudioScheduledSourceNode[] = [];
  const run = <T extends AudioScheduledSourceNode>(n: T) => {
    n.start();
    running.push(n);
    return n;
  };
  level.gain.value = 0;
  send.gain.value = 0.25;
  lid.type = "lowpass";
  lid.frequency.value = bed.lid;
  lid.connect(level);

  /** Slow tide on a parameter, so nothing stands still. */
  const drift = (param: AudioParam, depth: number, rate: number) => {
    const lfo = ctx.createOscillator();
    const by = ctx.createGain();
    lfo.frequency.value = rate;
    by.gain.value = depth;
    lfo.connect(by).connect(param);
    run(lfo);
  };
  drift(lid.frequency, bed.lid * 0.3, 0.07);
  const swell = ctx.createGain();
  const voices: [osc: OscillatorNode, note: number, other: number][] = [];
  swell.gain.value = 0.9;
  lid.disconnect();
  lid.connect(swell).connect(level);
  let awake = true;
  let turn = false;
  let nextTide = ctx.currentTime + vary(16, 30);

  bed.drone.forEach(([note, gain, type = "sine"], i) => {
    const amp = ctx.createGain();
    amp.gain.value = gain;
    drift(amp.gain, gain * 0.45, 0.05 + i * 0.023);
    for (const detune of [-4, 4]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz(note);
      osc.detune.value = detune;
      osc.connect(amp);
      run(osc);
      voices.push([osc, note, bed.other[i] ?? note]);
    }
    amp.connect(lid);
  });

  const air = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const airLevel = ctx.createGain();
  air.buffer = s.noise.pink;
  air.loop = true;
  band.type = "bandpass";
  band.frequency.value = bed.air.freq;
  band.Q.value = bed.air.q;
  airLevel.gain.value = bed.air.gain;
  drift(band.frequency, bed.air.freq * 0.4, 0.09);
  drift(airLevel.gain, bed.air.gain * 0.4, 0.061);
  air.connect(band).connect(airLevel).connect(level);
  run(air);

  if (bed.hum) {
    // mains: the odd overtones of a tired transformer
    for (const [k, g] of [[2, 0.02], [3, 0.016], [5, 0.009], [7, 0.005]]) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.frequency.value = bed.hum * k;
      amp.gain.value = g;
      drift(amp.gain, g * 0.5, 0.2 + k * 0.05);
      osc.connect(amp).connect(level);
      run(osc);
    }
  }
  level.connect(out);
  level.connect(send).connect(s.wet);
  return {
    level: new Dial(level.gain, 0.5),
    /** The drone comes and goes like a tide: never the same length, silence as long as sound. */
    tide(now: number) {
      if (now < nextTide) return;
      awake = !awake;
      swell.gain.cancelScheduledValues(now);
      swell.gain.setTargetAtTime(awake ? vary(0.5, 1) : 0.02, now, awake ? 4.5 : 3);
      if (awake) {
        turn = !turn;
        voices.forEach(([osc, note, other]) => osc.frequency.setValueAtTime(hz(turn ? other : note), now));
      }
      nextTide = now + (awake ? vary(18, 38) : vary(14, 34));
    },
    stop(at: number) {
      running.forEach((n) => n.stop(at));
      send.gain.setTargetAtTime(0, at - 0.3, 0.1);
    },
  };
}

/** Meters over which one place turns into the next, the same as its light. */
const BLEND = 9;

/** How much of each theme is heard at `x`. */
export function mixAt(level: LevelData, x: number): Map<Theme, number> {
  const mix = new Map<Theme, number>();
  const add = (t: Theme, v: number) => v > 0 && mix.set(t, (mix.get(t) ?? 0) + v);
  const list = level.sections;
  const i = Math.max(0, list.findIndex((s) => x < s.toX || s === list[list.length - 1]));
  const here = list[i];
  if (!here) return mix;
  const after = list[i + 1] ? clamp((x - (here.toX - BLEND / 2)) / BLEND, 0, 0.5) : 0;
  const before = i > 0 ? clamp((here.fromX + BLEND / 2 - x) / BLEND, 0, 0.5) : 0;
  add(here.theme, 1 - after - before);
  if (after) add(list[i + 1].theme, after);
  if (before) add(list[i - 1].theme, before);
  return mix;
}

/** The place itself. Only what is near is running; a bed nobody hears is let go. */
export function createAmbience(s: Stage, out: AudioNode, level: LevelData) {
  const beds = new Map<Theme, ReturnType<typeof playBed> & { silent: number }>();
  let nextDetail = s.ctx.currentTime + 3;
  return {
    /** `calm` 0..1: details keep quiet while something is after him, or in the dark. */
    move(x: number, now: number, calm: number) {
      const mix = mixAt(level, x);
      for (const [theme, share] of mix) {
        const bed = beds.get(theme) ?? { ...playBed(s, out, BEDS[theme] ?? BEDS.unknown), silent: 0 };
        beds.set(theme, bed);
        bed.silent = 0;
        bed.level.to(Math.sqrt(share), now);
        bed.tide(now);
      }
      for (const [theme, bed] of beds) {
        if (mix.has(theme)) continue;
        bed.level.to(0, now);
        bed.silent ||= now;
        if (now - bed.silent < 4) continue;
        bed.stop(now + 0.1);
        beds.delete(theme);
      }
      if (now < nextDetail) return;
      const theme = [...mix].sort((a, b) => b[1] - a[1])[0]?.[0];
      const bed = (theme && BEDS[theme]) || BEDS.unknown;
      nextDetail = now + vary(...bed.every);
      if (calm > 0.6) bed.detail(s, spot(s, { pan: vary(-0.8, 0.8), gain: vary(0.6, 1), room: 0.9 }), now + 0.03);
    },
    stop(at: number) {
      beds.forEach((b) => b.stop(at));
      beds.clear();
    },
  };
}
