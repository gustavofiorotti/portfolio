// The few bricks every sound of the game is made of: no files, only oscillators and noise.

export type Noise = { white: AudioBuffer; pink: AudioBuffer; brown: AudioBuffer; crackle: AudioBuffer };

/** Where sounds are built: `dry` goes straight to the output, `wet` through the room. */
export type Stage = {
  ctx: BaseAudioContext;
  noise: Noise;
  dry: AudioNode;
  wet: AudioNode;
  /** Soft saturation: gives low sounds the overtones a phone speaker can play. */
  grit: Float32Array<ArrayBuffer>;
};

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Random between two values: no two steps sound alike. */
export const vary = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

const SILENT = 0.0001;

/** What is still sounding in each spot, and how to take the spot down after the last of it. */
const spots = new WeakMap<AudioNode, { sounding: number; close: () => void }>();

/**
 * Unplugs a sound the moment it ends, and its spot with the last one. The browser would do it too,
 * but only when it collects garbage: until then hundreds of silent nodes cost a phone its battery.
 */
export function until(source: AudioScheduledSourceNode, tail: AudioNode, out: AudioNode) {
  const place = spots.get(out);
  if (place) place.sounding += 1;
  source.onended = () => {
    tail.disconnect();
    if (place && --place.sounding === 0) place.close();
  };
}

/** A place in the stereo field, with its share of room. One-shot sounds connect to it and forget it. */
export function spot(s: Stage, { pan = 0, gain = 1, room = 0.15 } = {}): GainNode {
  const input = s.ctx.createGain();
  const side = s.ctx.createStereoPanner();
  input.gain.value = gain;
  side.pan.value = clamp(pan, -0.85, 0.85);
  input.connect(side).connect(s.dry);
  let send: GainNode | undefined;
  if (room > 0) {
    send = s.ctx.createGain();
    send.gain.value = room;
    side.connect(send).connect(s.wet);
  }
  spots.set(input, {
    sounding: 0,
    close: () => {
      side.disconnect();
      send?.disconnect();
    },
  });
  return input;
}

type Shape = { at: number; attack?: number; hold?: number; decay: number; gain: number };

function envelope(s: Stage, { at, attack = 0.002, hold = 0, decay, gain }: Shape) {
  const amp = s.ctx.createGain();
  const p = amp.gain;
  p.setValueAtTime(SILENT, at);
  p.linearRampToValueAtTime(gain, at + attack);
  if (hold > 0) p.setValueAtTime(gain, at + attack + hold);
  p.exponentialRampToValueAtTime(SILENT, at + attack + hold + decay);
  return { amp, end: at + attack + hold + decay + 0.02 };
}

type Tone = Shape & { freq: number; to?: number; glide?: number; type?: OscillatorType; detune?: number };

export function tone(s: Stage, out: AudioNode, t: Tone) {
  const osc = s.ctx.createOscillator();
  const { amp, end } = envelope(s, t);
  osc.type = t.type ?? "sine";
  if (t.detune) osc.detune.value = t.detune;
  osc.frequency.setValueAtTime(t.freq, t.at);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, t.at + (t.glide ?? t.decay));
  osc.connect(amp).connect(out);
  until(osc, amp, out);
  osc.start(t.at);
  osc.stop(end);
  return osc;
}

type Hiss = Shape & { color?: keyof Noise; filter?: BiquadFilterType; freq: number; to?: number; q?: number; rate?: number };

export function hiss(s: Stage, out: AudioNode, h: Hiss) {
  const src = s.ctx.createBufferSource();
  const filter = s.ctx.createBiquadFilter();
  const { amp, end } = envelope(s, h);
  src.buffer = s.noise[h.color ?? "white"];
  src.loop = true;
  src.playbackRate.value = h.rate ?? 1;
  filter.type = h.filter ?? "bandpass";
  filter.Q.value = h.q ?? 0.8;
  filter.frequency.setValueAtTime(h.freq, h.at);
  if (h.to) filter.frequency.exponentialRampToValueAtTime(h.to, h.at + (h.attack ?? 0.002) + (h.hold ?? 0) + h.decay);
  src.connect(filter).connect(amp).connect(out);
  until(src, amp, out);
  src.start(h.at, Math.random() * src.buffer.duration);
  src.stop(end);
}

/** A struck bar or glass: a few partials, the high ones die first. */
export function bell(s: Stage, out: AudioNode, at: number, freq: number, gain: number, decay: number, partials = GLASS) {
  for (const [ratio, level, life] of partials) {
    if (freq * ratio > 14000) continue;
    tone(s, out, { at, freq: freq * ratio, gain: gain * level, decay: decay * life, attack: 0.003 });
  }
}
type Partials = readonly (readonly [ratio: number, level: number, life: number])[];
export const GLASS: Partials = [[1, 1, 1], [2.76, 0.32, 0.45], [5.4, 0.14, 0.22], [8.93, 0.05, 0.12]];
export const WOOD: Partials = [[1, 1, 1], [3.93, 0.28, 0.3], [9.2, 0.08, 0.12]];
export const METAL: Partials = [[1, 0.8, 1], [1.51, 0.5, 0.8], [2.43, 0.45, 0.65], [3.87, 0.3, 0.4], [5.12, 0.2, 0.3]];

/** Turns a parameter only when it really moved, so sixty frames a second do not pile up events. */
export class Dial {
  private last = NaN;
  constructor(private param: AudioParam, private glide = 0.08) {}
  to(value: number, now: number, glide = this.glide) {
    if (Math.abs(value - this.last) <= Math.max(1e-4, Math.abs(this.last) * 0.015)) return;
    this.last = value;
    this.param.setTargetAtTime(value, now, glide);
  }
}

function buffer(ctx: BaseAudioContext, seconds: number, channels: number, fill: (data: Float32Array, rate: number) => void) {
  const b = ctx.createBuffer(channels, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < channels; c++) fill(b.getChannelData(c), ctx.sampleRate);
  return b;
}

const rand = () => Math.random() * 2 - 1;

/** Fades the end of a loop into its beginning, so it does not click every time around. */
function seamless(d: Float32Array, rate: number) {
  const n = Math.floor(rate * 0.05);
  const from = d.length - n;
  for (let i = 0; i < n; i++) d[from + i] = d[from + i] * (1 - i / n) + d[0] * (i / n);
}

export function makeNoise(ctx: BaseAudioContext): Noise {
  return {
    white: buffer(ctx, 1.5, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = rand(); }),
    pink: buffer(ctx, 3, 1, (d, rate) => {
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < d.length; i++) {
        const w = rand();
        a = 0.99765 * a + w * 0.099046;
        b = 0.963 * b + w * 0.2965164;
        c = 0.57 * c + w * 1.0526913;
        d[i] = (a + b + c + w * 0.1848) * 0.2;
      }
      seamless(d, rate);
    }),
    brown: buffer(ctx, 3, 1, (d, rate) => {
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = (last + 0.02 * rand()) / 1.02;
        d[i] = last * 3.5;
      }
      seamless(d, rate);
    }),
    // dry little snaps at uneven distances: electricity, embers, stick-slip
    crackle: buffer(ctx, 2.3, 1, (d, rate) => {
      let next = 0, level = 0;
      for (let i = 0; i < d.length; i++) {
        if (i >= next) {
          level = Math.random() ** 3;
          next = i + rate * (0.002 + Math.random() ** 3 * 0.09);
        }
        level *= 0.994;
        d[i] = rand() * level;
      }
    }),
  };
}

/** The room: a dark hall, darker as it fades, a little different in each ear. */
export function makeRoom(ctx: BaseAudioContext, seconds = 1.9) {
  return buffer(ctx, seconds, 2, (d, rate) => {
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      low += (rand() - low) * (0.55 * (1 - t) ** 2 + 0.05);
      d[i] = low * (1 - t) ** 3.2 * Math.min(1, i / (rate * 0.012));
    }
  });
}

export function makeGrit() {
  const curve = new Float32Array(257);
  for (let i = 0; i < 257; i++) curve[i] = Math.tanh(((i - 128) / 128) * 3.2);
  return curve;
}
