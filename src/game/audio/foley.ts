import type { Floor } from "./events";
import { bell, clamp, GLASS, hiss, hz, METAL, tone, vary, WOOD, type Stage } from "./synth";

/** How each floor answers: the pitch of its body, how dull it is, how loud its grain is. */
const FLOORS: Record<Floor, { body: number; dull: number; grain: number; ring?: "wood" | "metal" }> = {
  "under-page": { body: 128, dull: 1500, grain: 0.5 }, // thick paper over nothing
  "card-depot": { body: 168, dull: 1050, grain: 0.36, ring: "wood" },
  "fuse-room": { body: 104, dull: 2400, grain: 0.3, ring: "metal" },
  "glass-hall": { body: 236, dull: 3200, grain: 0.22 },
  "bobby-corner": { body: 112, dull: 620, grain: 0.3 }, // rug
  crate: { body: 205, dull: 900, grain: 0.26, ring: "wood" },
};
const floorOf = (f: Floor) => FLOORS[f] ?? FLOORS["under-page"];

let foot = 1;

/** One of `n`, never the one before: `last` remembers it. */
function another(last: { take: number }, n: number) {
  last.take = (last.take + 1 + Math.floor(Math.random() * (n - 1))) % n;
  return last.take;
}
const lastStep = { take: 0 };
const lastDrag = { take: 0 };

/** Ways to put a foot down: how high it sounds, how dull, how much coat brushes, and what else is under it. */
const STEPS = [
  { body: 1, dull: 1, brush: 1, late: 0 },
  { body: 0.88, dull: 0.75, brush: 0.6, late: 0.034 }, // heel first, then the rest
  { body: 1.12, dull: 1.3, brush: 1.7, late: 0 }, // on the tips
  { body: 0.94, dull: 0.85, brush: 2.4, late: 0 }, // drags the coat along
  { body: 1.05, dull: 1.1, brush: 0.8, late: 0, grain: true }, // a crumb under it
  { body: 0.8, dull: 0.62, brush: 0.9, late: 0 }, // with all his weight
] as const;

/** A small furry body touching the floor: a soft pat, the brush of the coat, the floor answering. */
export function step(s: Stage, out: AudioNode, at: number, floor: Floor, push: boolean) {
  const f = floorOf(floor);
  const how = STEPS[another(lastStep, STEPS.length)];
  foot = -foot;
  const body = f.body * how.body * (1 + foot * 0.045) * vary(0.95, 1.05);
  const dull = f.dull * how.dull * vary(0.88, 1.12);
  const level = (push ? 0.75 : 1) * vary(0.78, 1.08);
  tone(s, out, { at, freq: body * 1.55, to: body * 0.8, glide: 0.05, gain: 0.2 * level, decay: 0.085 });
  hiss(s, out, { at, color: "pink", filter: "lowpass", freq: dull, gain: f.grain * 0.42 * level, attack: 0.006, decay: 0.06 });
  hiss(s, out, { at: at + 0.012, freq: 3800 * vary(0.8, 1.15), q: 0.6, gain: 0.018 * level * how.brush, attack: 0.02, decay: 0.05 + 0.025 * how.brush });
  hiss(s, out, { at, freq: dull * 1.25, q: 1.1, gain: f.grain * 0.16 * level, attack: 0.002, decay: 0.03 });
  if (how.late) tone(s, out, { at: at + how.late, freq: body * 2, to: body * 1.1, glide: 0.03, gain: 0.09 * level, decay: 0.05 });
  if ("grain" in how) hiss(s, out, { at: at + 0.02, color: "crackle", freq: 2400, q: 0.9, gain: 0.7 * f.grain * level, attack: 0.004, decay: 0.05 });
  if (f.ring === "wood") bell(s, out, at, body * 2.4, 0.03 * level, 0.08, WOOD);
  if (f.ring === "metal") bell(s, out, at, 410 * how.body * vary(0.97, 1.03), 0.011 * level, 0.22, METAL);
}

/** A crate gives way a little with every step he pushes. `load`: how many of them; two groan lower and longer. */
export function drag(s: Stage, out: AudioNode, at: number, load: number) {
  const heavy = load > 1;
  const low = heavy ? 0.68 : 1;
  const long = heavy ? 1.7 : 1;
  const g = (heavy ? 1.3 : 1) * vary(0.75, 1.05);
  switch (another(lastDrag, 6)) {
    case 0: // a long dull scrape
      hiss(s, out, { at, color: "brown", freq: 420 * low, to: 260 * low, q: 0.9, gain: 0.85 * g, attack: 0.09, decay: 0.24 * long });
      break;
    case 1: // it sticks, then slips, twice
      for (const d of [0, 0.13 * long]) {
        hiss(s, out, { at: at + d, color: "pink", freq: 720 * low, to: 380 * low, q: 1.4, gain: 0.26 * g, attack: 0.02, decay: 0.09 * long });
        tone(s, out, { at: at + d, freq: 128 * low, to: 74 * low, glide: 0.05, gain: 0.13 * g, decay: 0.07 });
      }
      break;
    case 2: // the wood creaks
      tone(s, out, { at, type: "sawtooth", freq: vary(170, 215) * low, to: vary(235, 290) * low, glide: 0.18 * long, gain: 0.026 * g, attack: 0.05, decay: 0.16 * long });
      hiss(s, out, { at, color: "crackle", freq: 900 * low, q: 2.2, gain: 1.1 * g, attack: 0.05, decay: 0.15 * long });
      break;
    case 3: // grit under a corner
      hiss(s, out, { at, color: "crackle", freq: 2500, to: 1500, q: 0.7, gain: 1 * g, attack: 0.03, decay: 0.2 * long });
      hiss(s, out, { at, color: "brown", freq: 330 * low, q: 0.8, gain: 0.45 * g, attack: 0.05, decay: 0.17 * long });
      break;
    case 4: // a corner catches: a knock
      bell(s, out, at + 0.03, vary(150, 190) * low, 0.1 * g, 0.12, WOOD);
      hiss(s, out, { at: at + 0.05, color: "pink", freq: 520 * low, q: 1, gain: 0.22 * g, attack: 0.04, decay: 0.15 * long });
      break;
    case 5: // paper on paper, higher
      hiss(s, out, { at, color: "pink", freq: 1150 * low, to: 1700 * low, q: 1.1, gain: 0.17 * g, attack: 0.1, decay: 0.14 * long });
      break;
  }
}

export function jump(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, color: "pink", freq: 520, to: 1500, q: 0.9, gain: 0.24, attack: 0.03, decay: 0.17 });
  tone(s, out, { at, freq: 150, to: 255, glide: 0.1, gain: 0.17, attack: 0.006, decay: 0.12 });
  // the effort, hardly a voice
  tone(s, out, { at: at + 0.015, type: "triangle", freq: 390 * vary(0.94, 1.07), to: 610, glide: 0.08, gain: 0.034, attack: 0.02, decay: 0.09 });
}

/** The harder he falls the lower, longer and louder. */
export function land(s: Stage, out: AudioNode, at: number, floor: Floor, speed: number) {
  const f = floorOf(floor);
  // an everyday jump lands at 10 m/s: the real weight is kept for the great falls
  const k = clamp(((speed - 1.5) / 14.5) ** 1.6, 0.06, 1);
  const body = f.body * (1 - k * 0.32);
  tone(s, out, { at, freq: body * 1.9, to: body * 0.55, glide: 0.09, gain: 0.2 + k * 0.42, decay: 0.12 + k * 0.17 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 420 + k * 500, gain: 0.25 + k * 0.6, decay: 0.09 + k * 0.12 });
  hiss(s, out, { at, color: "pink", filter: "lowpass", freq: f.dull * 1.3, to: 260, gain: f.grain * (0.35 + k * 0.6), attack: 0.004, decay: 0.1 + k * 0.14 });
  // the coat settles, and a little dust
  hiss(s, out, { at: at + 0.05, freq: 3000, to: 1500, q: 0.5, gain: 0.02 + k * 0.035, attack: 0.04, decay: 0.16 + k * 0.2 });
  if (f.ring) bell(s, out, at, body * (f.ring === "wood" ? 2.2 : 3.1), 0.03 + k * 0.06, 0.12 + k * 0.3, f.ring === "wood" ? WOOD : METAL);
}

/** A big hollow cardboard crate comes down. */
export function boxLand(s: Stage, out: AudioNode, at: number, speed: number) {
  const k = clamp(speed / 12, 0.15, 1);
  tone(s, out, { at, freq: 118, to: 46, glide: 0.14, gain: 0.35 + k * 0.4, decay: 0.2 + k * 0.2 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 700, to: 180, gain: 0.5 + k * 0.6, decay: 0.2 + k * 0.1 });
  bell(s, out, at, 231, 0.09 * k, 0.16, WOOD);
  bell(s, out, at + 0.055, 262, 0.035 * k, 0.1, WOOD);
}

/** The slab gives in: dry fibers snapping. */
export function crack(s: Stage, out: AudioNode, at: number) {
  for (const d of [0, 0.05, 0.13, 0.24, 0.33]) {
    const t = at + d + vary(0, 0.02);
    hiss(s, out, { at: t, freq: vary(900, 2600), q: 3, gain: vary(0.2, 0.4), attack: 0.001, decay: vary(0.02, 0.05) });
    tone(s, out, { at: t, type: "triangle", freq: vary(170, 260), to: 120, glide: 0.05, gain: 0.1, decay: 0.05 });
  }
}

export function crumbled(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 1500, to: 500, q: 0.7, gain: 0.42, attack: 0.001, decay: 0.12 });
  hiss(s, out, { at: at + 0.03, color: "pink", filter: "lowpass", freq: 1200, to: 200, gain: 0.4, attack: 0.06, decay: 0.55 });
  tone(s, out, { at, freq: 150, to: 52, glide: 0.4, gain: 0.3, decay: 0.5 });
  for (let i = 0; i < 4; i++) bell(s, out, at + 0.1 + i * vary(0.06, 0.11), vary(320, 720), 0.035, 0.07, WOOD);
}

/** A board his head goes through: one hard crack, the fibers tearing after it, and the pieces rattling down a moment later. */
export function burst(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 2100, to: 700, q: 0.8, gain: 0.6, attack: 0.001, decay: 0.09 });
  tone(s, out, { at, freq: 240, to: 88, glide: 0.07, gain: 0.5, attack: 0.001, decay: 0.16 });
  bell(s, out, at, 310, 0.13, 0.12, WOOD);
  for (let i = 0; i < 6; i++) hiss(s, out, { at: at + 0.02 + i * vary(0.014, 0.028), freq: vary(1100, 3400), q: 3, gain: vary(0.2, 0.42), attack: 0.001, decay: vary(0.02, 0.05) });
  for (let i = 0; i < 9; i++) bell(s, out, at + 0.75 + i * vary(0.04, 0.09), vary(360, 980), vary(0.025, 0.06), 0.07, WOOD);
}

/** Thick glass that lets go: one crack, and then the pieces, high and uneven, on their way down. */
export function shattered(s: Stage, out: AudioNode, at: number) {
  hiss(s, out, { at, freq: 5200, to: 2400, q: 0.8, gain: 0.34, attack: 0.001, decay: 0.16 });
  tone(s, out, { at, freq: 190, to: 70, glide: 0.2, gain: 0.2, decay: 0.3 });
  for (let i = 0; i < 9; i++) bell(s, out, at + 0.02 + i * vary(0.03, 0.09), vary(1500, 4200), 0.03, 0.22, METAL);
}

/**
 * A heavy key the size of a doormat: it gives way, its latch catches, and the chain of what it moves
 * is taken up; let go, the spring throws it back. Most of it is over 300 Hz, where a phone or a
 * laptop still plays, and over the box that is being dragged onto it.
 */
export function plate(s: Stage, out: AudioNode, at: number, down: boolean) {
  const f = down ? 84 : 116;
  tone(s, out, { at, freq: f * 2, to: f, glide: 0.05, gain: down ? 0.5 : 0.24, decay: 0.2 });
  tone(s, out, { at, type: "triangle", freq: down ? 520 : 390, to: down ? 300 : 560, glide: 0.05, gain: down ? 0.4 : 0.24, decay: 0.12 });
  hiss(s, out, { at, freq: down ? 900 : 1300, q: 1.2, gain: down ? 0.7 : 0.45, attack: 0.001, decay: 0.06 });
  const latch = at + (down ? 0.075 : 0.05);
  hiss(s, out, { at: latch, freq: 2300, q: 1.8, gain: down ? 0.55 : 0.3, attack: 0.001, decay: 0.03 });
  bell(s, out, latch, down ? 392 : 494, down ? 0.2 : 0.12, 0.42, METAL);
  if (!down) return;
  for (let i = 0; i < 4; i++) {
    const link = latch + 0.09 + i * vary(0.055, 0.07);
    hiss(s, out, { at: link, freq: vary(1500, 2100), q: 4, gain: 0.34 - i * 0.05, attack: 0.001, decay: 0.03 });
    bell(s, out, link, 620 + i * 45, 0.045, 0.09, METAL);
  }
}

/** The big button on the other side goes down under a small weight: the knock, its latch, and two notes that say "done". */
export function helped(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 240, to: 96, glide: 0.05, gain: 0.6, attack: 0.001, decay: 0.18 });
  tone(s, out, { at, type: "triangle", freq: 560, to: 320, glide: 0.05, gain: 0.35, attack: 0.001, decay: 0.1 });
  hiss(s, out, { at, freq: 1500, q: 1.2, gain: 0.7, attack: 0.001, decay: 0.05 });
  hiss(s, out, { at: at + 0.07, freq: 2500, q: 1.8, gain: 0.5, attack: 0.001, decay: 0.03 });
  bell(s, out, at + 0.13, hz(74), 0.16, 0.4, METAL);
  bell(s, out, at + 0.26, hz(81), 0.18, 0.8, METAL);
}

/** Heavy cloth moved aside. */
export function veil(s: Stage, out: AudioNode, at: number, open: boolean) {
  hiss(s, out, { at, color: "pink", freq: open ? 700 : 1100, to: open ? 1500 : 500, q: 0.6, gain: 0.16, attack: 0.12, decay: 0.3 });
}

/** A lift reaches its stop. */
export function dock(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 170, to: 92, glide: 0.06, gain: 0.24, decay: 0.14 });
  bell(s, out, at, 294, 0.035, 0.3, METAL);
}

export function doorStop(s: Stage, out: AudioNode, at: number, open: boolean) {
  tone(s, out, { at, freq: open ? 150 : 104, to: open ? 80 : 42, glide: 0.1, gain: open ? 0.26 : 0.55, decay: open ? 0.16 : 0.34 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: open ? 700 : 480, gain: open ? 0.4 : 0.8, decay: 0.17 });
  bell(s, out, at, open ? 330 : 172, 0.055, 0.5, METAL);
}

/** Tons of steel dropped on a stone floor: the blow, the whole plate ringing, and the place answering. */
export function slam(s: Stage, out: AudioNode, at: number) {
  tone(s, out, { at, freq: 128, to: 29, glide: 0.2, gain: 1, attack: 0.001, decay: 0.75 });
  hiss(s, out, { at, color: "brown", filter: "lowpass", freq: 1500, to: 130, gain: 1.4, attack: 0.001, decay: 0.42 });
  hiss(s, out, { at, freq: 3100, to: 900, q: 0.6, gain: 0.55, attack: 0.001, decay: 0.12 });
  for (const [freq, gain, life] of [[67, 0.3, 1.9], [113, 0.24, 1.5], [186, 0.15, 1.1]]) bell(s, out, at, freq, gain, life, METAL);
  // it jumps once in its rail
  tone(s, out, { at: at + 0.13, freq: 92, to: 38, glide: 0.1, gain: 0.42, attack: 0.001, decay: 0.24 });
  bell(s, out, at + 0.13, 149, 0.1, 0.6, METAL);
  hiss(s, out, { at: at + 0.13, freq: 1900, q: 1.2, gain: 0.2, attack: 0.001, decay: 0.07 });
}

/** Something without a body throws itself at that steel from the other side; `force` 0..1. */
export function battered(s: Stage, out: AudioNode, at: number, force: number) {
  // it comes at it: the air before the blow
  hiss(s, out, { at: Math.max(at - 0.16, s.ctx.currentTime), color: "brown", filter: "lowpass", freq: 160, to: 700, gain: 0.5, attack: 0.14, decay: 0.04 });
  tone(s, out, { at, freq: 92, to: 34, glide: 0.14, gain: 0.95, attack: 0.002, decay: 0.5 });
  hiss(s, out, { at, freq: 900, to: 280, q: 0.7, gain: 0.45, attack: 0.002, decay: 0.2 });
  bell(s, out, at, 71 + force * 9, 0.26, 1.3, METAL);
  bell(s, out, at + 0.01, 158, 0.11, 0.8, METAL);
  // the plates rattle in their rivets
  for (let i = 0; i < 4; i++) hiss(s, out, { at: at + 0.06 + i * vary(0.035, 0.06), freq: vary(1500, 2600), q: 5, gain: 0.16 * force, attack: 0.001, decay: 0.03 });
}

/** A token lands in a clay bowl: each one a step up, the fuller the bowl the duller. */
export function poured(s: Stage, out: AudioNode, at: number, count: number) {
  const up = [0, 2, 4, 7, 9][count % 5] + 12 * Math.min(1, Math.floor(count / 5));
  bell(s, out, at, hz(74 + up), 0.13, 0.42, WOOD);
  bell(s, out, at + 0.07, hz(74 + up) * 1.01, 0.045, 0.2, WOOD);
  hiss(s, out, { at, color: "crackle", freq: 2300, gain: 0.6, attack: 0.002, decay: 0.05 });
}

/** A piece of the switch goes back where it was. `n`: which; the last is the key. */
export function fixed(s: Stage, out: AudioNode, at: number, n: number) {
  tone(s, out, { at, freq: 210 + n * 24, to: 96, glide: 0.05, gain: 0.45, attack: 0.001, decay: 0.14 });
  hiss(s, out, { at, freq: 2100, q: 1.3, gain: 0.34, attack: 0.001, decay: 0.035 });
  bell(s, out, at, hz([69, 73, 76, 81][n]), 0.1, n === 3 ? 0.9 : 0.4, GLASS);
}

/** The spring of a key counting down. */
export function tick(s: Stage, out: AudioNode, at: number, hurry: boolean) {
  hiss(s, out, { at, freq: hurry ? 3400 : 2600, q: 3, gain: 0.3, attack: 0.001, decay: 0.022 });
  bell(s, out, at, hurry ? 1240 : 930, 0.05, 0.06, WOOD);
}

/** One icon of the dock taking his weight: glass, and each one a note further up than the last. */
export function icon(s: Stage, out: AudioNode, at: number, n: number) {
  const STEPS = [62, 66, 69, 71, 74, 78, 81, 83, 86];
  bell(s, out, at, hz(STEPS[n % STEPS.length]), 0.085, 0.75, GLASS);
  hiss(s, out, { at, freq: 1500, to: 2600, q: 1.2, gain: 0.05, attack: 0.03, decay: 0.09 });
}

/** The bars of an icon swing round and lock: a slide, and then as many knocks as it has bars. */
export function turn(s: Stage, out: AudioNode, at: number, on: boolean) {
  hiss(s, out, { at, color: "pink", freq: on ? 420 : 900, to: on ? 1300 : 380, q: 1.4, gain: 0.3, attack: 0.05, decay: 0.24 });
  [0, 0.07, 0.13].forEach((d, i) => {
    const t = at + 0.24 + d;
    bell(s, out, t, (on ? 250 + i * 62 : 340 - i * 55) * vary(0.98, 1.02), 0.12, 0.32, METAL);
    tone(s, out, { at: t, type: "sine", freq: 120, gain: 0.16, attack: 0.002, decay: 0.07 });
  });
}
