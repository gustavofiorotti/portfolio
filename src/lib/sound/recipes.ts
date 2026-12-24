import { bell, clamp, GLASS, hiss, hz, METAL, say, tone, until, vary, WOOD, type Stage } from "./synth";

type Make = (s: Stage, out: AudioNode, at: number, amount: number) => void;
type Recipe = { gain: number; room: number; make: Make };

/** Every sound of the site but the purr, which lasts as long as the petting. All original, made by code. */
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
  poke: { gain: 1.3, room: 0.08, make: (s, out, at, level) => {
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
  yawn: { gain: 0.72, room: 0.15, make: (s, out, at) => {
    hiss(s, out, { at, color: "pink", freq: 600, to: 1300, q: 1.2, gain: 0.12, attack: 0.4, decay: 0.12 });
    say(s, out, { at: at + 0.45, from: 250, top: 330, to: 150, len: 0.95, gain: 0.42, mouth: 520, open: 1.6 });
  } },

  /** "Huh?!" */
  wake: { gain: 1.7, room: 0.1, make: (s, out, at) => {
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

  /** 404: the sign fails under the flashlight: a drop (1) or a sag (less). */
  led: { gain: 1, room: 0.1, make: (s, out, at, k) => {
    hiss(s, out, { at, color: "crackle", filter: "highpass", freq: 2200, gain: 0.5 * k, attack: 0.001, decay: 0.07 });
    hiss(s, out, { at, freq: vary(3000, 4200), q: 2, gain: 0.16 * k, attack: 0.001, decay: 0.012 });
    tone(s, out, { at, type: "sawtooth", freq: 120, gain: 0.03 * k, attack: 0.004, decay: 0.09 });
  } },

  /** The projects' counter: `count` notches of a wheel while the number rolls. */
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

export type Sound = keyof typeof RECIPES | "purr";

/** How long he goes on after a stroke (s), and how softly he stops. */
const PURR_FOR = 0.9;
const PURR_FADE = 0.22;

/** Bobby purring: each stroke keeps him going a little longer, and it fades by itself after the last one. */
export function createPurr(s: Stage) {
  let voice: { level: GainNode; sources: AudioScheduledSourceNode[] } | null = null;

  const start = (at: number) => {
    const { ctx } = s;
    const level = ctx.createGain();
    const pulse = ctx.createGain(); // the flutter of the throat, on noise and buzz alike
    const breath = ctx.createGain();
    const mouth = ctx.createBiquadFilter();
    const flutter = ctx.createOscillator();
    const slow = ctx.createOscillator();
    const slowDepth = ctx.createGain();
    const depth = ctx.createGain();
    const buzz = ctx.createOscillator();
    const buzzLevel = ctx.createGain();
    const air = ctx.createBufferSource();
    level.gain.value = 0;
    flutter.frequency.value = 23;
    depth.gain.value = 0.5;
    pulse.gain.value = 0.5;
    flutter.connect(depth).connect(pulse.gain);
    slow.frequency.value = 0.75; // in and out
    slowDepth.gain.value = 0.3;
    breath.gain.value = 0.7;
    slow.connect(slowDepth).connect(breath.gain);
    buzz.type = "sawtooth";
    buzz.frequency.value = 92;
    buzzLevel.gain.value = 0.35;
    air.buffer = s.noise.pink;
    air.loop = true;
    mouth.type = "lowpass";
    mouth.frequency.value = 520;
    buzz.connect(buzzLevel).connect(mouth);
    air.connect(mouth);
    mouth.connect(pulse).connect(breath).connect(level).connect(s.dry);
    const sources = [air, buzz, flutter, slow];
    sources.forEach((o) => o.start(at));
    const mine = { level, sources };
    until(air, level, s.dry, () => {
      if (voice === mine) voice = null;
    });
    voice = mine;
    return mine;
  };

  const fade = (v: NonNullable<typeof voice>, at: number, soft: number) => {
    v.level.gain.setTargetAtTime(0, at, soft);
    v.sources.forEach((o) => o.stop(at + soft * 7));
  };

  return {
    go(at: number) {
      const v = voice ?? start(at);
      v.level.gain.cancelScheduledValues(at);
      v.level.gain.setTargetAtTime(0.22, at, 0.12);
      fade(v, at + PURR_FOR, PURR_FADE);
    },
    hush(at: number) {
      if (!voice) return;
      voice.level.gain.cancelScheduledValues(at);
      fade(voice, at, 0.03);
      voice = null;
    },
  };
}
