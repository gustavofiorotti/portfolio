import type { GameView, LevelData } from "../core/types";
import { SPARK_IN, SPARK_LANDS } from "../render/prowl";
import { DEAD_TIME } from "../core/tuning";
import { createAmbience } from "./ambience";
import type { GameCue } from "./index";
import * as electric from "./electric";
import { CHARGE, createListener, type GameSound } from "./events";
import * as foley from "./foley";
import * as folk from "./folk";
import { createAsides } from "./asides";
import { createCrowd } from "./crowd";
import { deaths } from "./deaths";
import { createLoops, near, reachOf, sideOf } from "./loops";
import * as music from "./music";
import { clamp, Dial, hiss, makeGrit, makeNoise, makeRoom, spot, vary, type Stage } from "./synth";
import * as voices from "./voices";

/** Loops and ambience follow the game this often; one-shot sounds are never late by a frame. */
const MIX_EVERY = 1 / 30;
/** The place stays under the footsteps: they are what the ear should follow. */
const BED = 0.42;
/** Seconds of true silence after the dark has gone. */
const EMPTY = 11;
const OPEN_AIR = 14000;
/** Behind a veil the world outside goes dull. */
const BEHIND_VEIL = 480;

/** Where each moment of the opening is on the screen: Bobby to the right, Gufi up in the header. */
const CUES: Record<GameCue, { pan?: number; gain: number; room: number }> = {
  yank: { pan: 0.35, gain: 0.7, room: 0.2 },
  clink: { gain: 0.7, room: 0.25 },
  break: { pan: 0.35, gain: 0.85, room: 0.35 },
  lamp: { gain: 0.85, room: 0.4 },
  flicker: { gain: 0.7, room: 0.3 },
  dark: { gain: 0.85, room: 0.6 },
  startle: { pan: -0.35, gain: 0.75, room: 0.3 },
  spark: { pan: 0.4, gain: 0.8, room: 0.4 },
  ember: { pan: -0.45, gain: 0.9, room: 0.6 },
  flight: { gain: 0.8, room: 0.6 },
  land: { gain: 0.9, room: 0.4 },
  relight: { gain: 1, room: 0.5 },
};

export type Engine = ReturnType<typeof createEngine>;

/** The mixing desk. Works on any context, so tests can render it to a buffer. */
export function createEngine(ctx: BaseAudioContext, output: AudioNode = ctx.destination) {
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  const room = ctx.createConvolver();
  const wet = ctx.createGain();
  limiter.threshold.value = -9;
  limiter.knee.value = 6;
  limiter.ratio.value = 14;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.16;
  room.buffer = makeRoom(ctx);
  wet.connect(room).connect(master);
  master.connect(limiter).connect(output);
  const base = { ctx, noise: makeNoise(ctx), grit: makeGrit() };
  const stage: Stage = { ...base, dry: master, wet };

  let run: ReturnType<typeof createRun> | null = null;

  const end = () => {
    run?.stop();
    run = null;
  };

  return {
    cue(name: GameCue, lasts?: number, late = 0) {
      const at = ctx.currentTime + 0.01;
      if (late > 0.4) return; // better nothing than out of time
      const out = spot(stage, CUES[name]);
      switch (name) {
        case "yank":
          electric.yank(stage, out, at);
          voices.growl(stage, out, at + 0.03);
          break;
        case "clink":
          electric.clink(stage, out, at);
          voices.growl(stage, out, at + 0.03);
          break;
        case "break": electric.breakSwitch(stage, out, at); break;
        case "lamp": electric.breakLamp(stage, out, at); break;
        case "flicker": electric.flicker(stage, out, at); break;
        case "dark": electric.goDark(stage, out, at); break;
        case "spark": electric.sparkRuns(stage, out, at); break;
        case "ember": electric.emberFalls(stage, out, at, SPARK_LANDS - SPARK_IN); break;
        case "startle": voices.startle(stage, out, at); break;
        case "flight": music.flight(stage, out, at, lasts); break;
        case "relight": folk.relight(stage, at, lasts ?? 5); break;
        case "land": foley.land(stage, out, at, "under-page", 8); break;
      }
    },
    start(level: LevelData) {
      end();
      run = createRun(stage, level);
    },
    frame(view: GameView) {
      run?.frame(view);
    },
    stop: end,
    master: new Dial(master.gain, 0.03),
  };
}

/** One game, from start to stop, on its own channel: stopping it silences what was still to come. */
function createRun(desk: Stage, level: LevelData) {
  const { ctx } = desk;
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  const hall = ctx.createGain();
  const bed = ctx.createGain();
  const hood = ctx.createBiquadFilter();
  const bedEcho = ctx.createGain();
  dry.connect(desk.dry);
  wet.connect(hall).connect(desk.wet);
  hood.type = "lowpass";
  hood.frequency.value = OPEN_AIR;
  bed.connect(hood).connect(dry);
  // its echo is taken after its volume, or the place would never be quite silent
  bedEcho.gain.value = 0.25;
  hood.connect(bedEcho).connect(wet);
  bed.gain.value = 0;
  const s: Stage = { ...desk, dry, wet };
  const surroundings = createAmbience(s, bed, level);
  const loops = createLoops(s, dry, level);
  // music and hums: they give way at once when the dark wakes
  const tenderDry = ctx.createGain();
  const tenderWet = ctx.createGain();
  tenderDry.connect(dry);
  tenderWet.connect(wet);
  const tender: Stage = { ...s, dry: tenderDry, wet: tenderWet };
  const tenderLevels = [new Dial(tenderDry.gain, 0.12), new Dial(tenderWet.gain, 0.12)];
  const asides = createAsides(tender, level);
  const listen = createListener(level);
  const bedLevel = new Dial(bed.gain, 0.4);
  const echo = new Dial(hall.gain, 0.8);
  const crowd = createCrowd(s, level);
  const hoodLid = new Dial(hood.frequency, 0.25);

  let mixed: { view: GameView; at: number } | null = null;
  let quietUntil = 0;
  /** The sounds of the last time he was caught, on a channel of their own: he can be back before they are over. */
  let death: { until: number; ends: GainNode[] } | null = null;
  let emptyUntil = 0;
  let aloneAt = Infinity;
  const place = { size: 1 };
  let ended = false;
  let strainIn = 0;

  const play = (e: GameSound, view: GameView, at: number) => {
    const g = view.gufi;
    const his = (gain = 1, wetness = 0.13) => spot(s, { gain, room: wetness });
    /** Somewhere in the level: quieter and to the side as it is farther. Null: too far to hear. */
    const there = (x: number, y: number, gain = 1, reach?: number) => {
      const v = near(reachOf(x - g.x, y - g.y), reach);
      return v > 0.01 ? spot(s, { pan: sideOf(x - g.x), gain: gain * v, room: 0.2 + (1 - v) * 0.3 }) : null;
    };
    const far = (from: { x: number; y?: number }, sound: (out: AudioNode) => void, gain?: number, reach?: number) => {
      const out = there(from.x, from.y ?? g.y, gain, reach);
      if (out) sound(out);
    };
    switch (e.kind) {
      case "step":
        foley.step(s, his(1.15), at, e.floor, e.push);
        if (e.push) foley.drag(s, his(0.9, 0.18), at, e.load);
        if (e.push && --strainIn <= 0) {
          strainIn = Math.round(vary(4, 8));
          voices.strain(s, his(0.6), at + 0.04);
        }
        break;
      case "jump": foley.jump(s, his(1.5), at); break;
      case "land": foley.land(s, his(1.15, 0.2), at, e.floor, e.speed); break;
      case "boxLand": far(e, (o) => foley.boxLand(s, o, at, e.speed)); break;
      case "token": music.token(s, spot(s, { pan: sideOf(e.x - g.x), room: 0.5 }), at, e.count); break;
      case "caught": {
        death?.ends.forEach((n) => n.disconnect());
        const ends = [ctx.createGain(), ctx.createGain()];
        const own: Stage = { ...s, dry: ends[0], wet: ends[1] };
        ends[0].connect(dry);
        ends[1].connect(wet);
        death = { until: at + DEAD_TIME[e.fate], ends };
        deaths[e.fate](own, spot(own, { gain: 0.85, room: 0.35 }), at);
        quietUntil = death.until + 0.2;
        break;
      }
      case "back":
        // he hurried back: what was still to come of it is not heard, and the place comes back with him
        if (death && at < death.until - 0.1) {
          death.ends.forEach((n) => n.gain.setTargetAtTime(0, at, 0.04));
          quietUntil = emptyUntil;
        }
        voices.back(s, his(0.8, 0.3), at);
        break;
      case "light": electric.lightUp(s, his(0.9, 0.5), at); break;
      case "charge": far(e, (o) => electric.charge(s, o, at, e.tall, CHARGE)); break;
      case "zap": far(e, (o) => electric.zap(s, o, at, e.tall), 0.8); break;
      case "crack": far(e, (o) => foley.crack(s, o, at), 2); break;
      case "crumbled": far(e, (o) => (e.glass ? foley.shattered : e.up ? foley.burst : foley.crumbled)(s, o, at)); break;
      case "tick": far(e, (o) => foley.tick(s, o, at, e.hurry), 1, 26); break;
      case "plate": far(e, (o) => foley.plate(s, o, at, e.down), 1, 20); break;
      case "doorStop": far(e, (o) => (e.slams ? foley.slam(s, o, at) : foley.doorStop(s, o, at, e.open)), 1, 20); break;
      case "switch": electric.toggle(s, spot(s, { pan: sideOf(e.x - g.x), gain: 0.85, room: 0.3 }), at, e.on); break;
      case "helped": far(e, (o) => foley.helped(s, o, at), 1.2, 20); break;
      case "veil": foley.veil(s, his(1, 0.2), at, e.open); break;
      case "dock": far(e, (o) => foley.dock(s, o, at)); break;
      case "icon": foley.icon(s, spot(s, { gain: 0.35 + e.force * 0.5, room: 0.45 }), at, e.n); break;
      case "tube": far(e, (o) => electric.tube(s, o, at, e.on), 0.6); break;
      case "turn": far(e, (o) => foley.turn(s, o, at, e.on), 1, 20); break;
      case "arrive":
        // nothing greets him while the silence after the dark lasts
        if (at < emptyUntil) break;
        music.arrive(tender, spot(tender, { gain: 0.9, room: 0.8 }), at + 0.2, e.place);
        break;
      case "darkWakes":
        // it came back before the silence was over
        aloneAt = Infinity;
        emptyUntil = quietUntil = 0;
        electric.bulb(s, spot(s, { pan: -0.7 * e.dir, gain: 0.8, room: 0.8 }), at);
        hiss(s, spot(s, { pan: -0.4 * e.dir, room: 0.7 }), { at, color: "brown", filter: "lowpass", freq: 90, to: 420, gain: 0.7, attack: 0.9, decay: 0.8 });
        break;
      case "lamp": far(e, (o) => electric.bulb(s, o, at + vary(0, 0.05)), 0.75, 24); break;
      case "darkGone":
        // light it cannot put out: it stops as if a door had closed, and nothing is left but his steps
        if (g.dead) break;
        emptyUntil = quietUntil = at + EMPTY;
        aloneAt = at + EMPTY - 1;
        break;
      case "blow":
        far(e, (o) => foley.battered(s, o, at + e.wait, e.force), 0.4 + e.force * 0.6, 30);
        // and the silence begins again after each one, until he has gone
        emptyUntil = quietUntil = at + EMPTY;
        aloneAt = at + EMPTY - 1;
        break;
      case "amazed": voices.amazed(s, spot(s, { pan: 0.4, gain: 0.75, room: 0.35 }), at); break;
      case "met":
        ended = true;
        voices.hug(s, spot(s, { pan: 0.1, gain: 0.8, room: 0.2 }), at);
        break;
      case "poured": foley.poured(s, spot(s, { pan: 0.05, gain: 0.8, room: 0.25 }), at, e.count); break;
      case "fixed": foley.fixed(s, spot(s, { pan: -0.12, gain: 0.8, room: 0.35 }), at, e.n); break;
      case "key": electric.toggle(s, spot(s, { pan: -0.12, room: 0.5 }), at, true); break;
      case "eating":
        ended = true;
        voices.munch(s, spot(s, { pan: 0.15, gain: 0.55, room: 0.15 }), at, view.tokens.filter((t) => t.taken).length);
        break;
      case "happy":
        ended = true;
        music.finale(s, spot(s, { gain: 0.9, room: 0.5 }), at + 0.1, view.bobby.joy);
        break;
    }
  };

  return {
    frame(view: GameView) {
      const now = ctx.currentTime;
      for (const e of listen(view)) play(e, view, now + 0.004);
      if (mixed && now - mixed.at < MIX_EVERY) return;
      const was = mixed?.view ?? view;
      mixed = { view, at: now };
      const cut = view.respawns !== was.respawns;
      const dread = cut ? 0 : loops.move(was, view, now);
      if (cut) loops.hush(now);
      tenderLevels.forEach((d) => d.to(dread > 0 ? 0 : 1, now));
      if (now >= aloneAt && !view.gufi.dead) {
        aloneAt = Infinity;
        music.alone(tender, spot(tender, { room: 0.9 }), now + 0.02);
      }
      const quiet = now < quietUntil || view.gufi.dead;
      const target = BED * (now < emptyUntil ? 0 : quiet ? 0.08 : 1) * (quiet ? 1 : (0.22 + 0.78 * view.light) * (1 - dread * 0.75) * (ended ? 0.35 : 1));
      bedLevel.to(target, now, quiet ? 0.07 : 0.9);
      hoodLid.to(view.veils?.some((v) => v.open) ? BEHIND_VEIL : OPEN_AIR, now);
      if (!quiet && !ended && view.light === 1 && dread === 0) {
        asides(view, now, place.size);
      }
      crowd(view, now, quiet);
      place.size = surroundings.move(view.gufi.x, view.gufi.y, now, quiet || ended ? 0 : clamp(view.light - dread * 2, 0, 1));
      echo.to(place.size ** 1.5, now);
    },
    stop() {
      const now = ctx.currentTime;
      dry.gain.setTargetAtTime(0, now, 0.08);
      wet.gain.setTargetAtTime(0, now, 0.08);
      loops.stop(now + 0.5);
      surroundings.stop(now + 0.5);
      setTimeout(() => {
        dry.disconnect();
        hall.disconnect();
      }, 900);
    },
  };
}
