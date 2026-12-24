import type { LevelData } from "../core/types";
import { bedOf, type Bed } from "./beds";
import { mixAt } from "./places";
import { Dial, hz, spot, vary, type Stage } from "./synth";

function playBed(s: Stage, out: AudioNode, bed: Bed) {
  const { ctx } = s;
  const level = ctx.createGain();
  const lid = ctx.createBiquadFilter();
  const running: AudioScheduledSourceNode[] = [];
  const run = <T extends AudioScheduledSourceNode>(n: T) => {
    n.start();
    running.push(n);
    return n;
  };
  level.gain.value = 0;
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
    },
  };
}

/** The place itself. Only what is near is running; a bed nobody hears is let go. */
export function createAmbience(s: Stage, out: AudioNode, level: LevelData) {
  const beds = new Map<Bed, ReturnType<typeof playBed> & { silent: number }>();
  let nextDetail = s.ctx.currentTime + 3;
  return {
    /** Returns how big the place is. `calm` 0..1: details keep quiet while something is after him, or in the dark. */
    move(x: number, y: number, now: number, calm: number) {
      const { mix, size } = mixAt(level, x, y);
      const shares = new Map<Bed, number>();
      for (const [section, share] of mix) {
        const bed = bedOf(section);
        shares.set(bed, (shares.get(bed) ?? 0) + share);
      }
      for (const [kind, share] of shares) {
        const bed = beds.get(kind) ?? { ...playBed(s, out, kind), silent: 0 };
        beds.set(kind, bed);
        bed.silent = 0;
        bed.level.to(Math.sqrt(share), now);
        bed.tide(now);
      }
      for (const [kind, bed] of beds) {
        if (shares.has(kind)) continue;
        bed.level.to(0, now);
        bed.silent ||= now;
        if (now - bed.silent < 4) continue;
        bed.stop(now + 0.1);
        beds.delete(kind);
      }
      if (now < nextDetail) return size;
      const bed = [...shares].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!bed) return size;
      nextDetail = now + vary(...bed.every);
      if (calm > 0.6) bed.detail(s, spot(s, { pan: vary(-0.8, 0.8), gain: vary(0.6, 1), room: 0.9 }), now + 0.03);
      return size;
    },
    stop(at: number) {
      beds.forEach((b) => b.stop(at));
      beds.clear();
    },
  };
}
