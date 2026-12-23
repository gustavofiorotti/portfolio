import type { GameView, LevelData } from "../core/types";
import { EAT_TIME } from "../core/tuning";
import { createAmbience } from "./ambience";
import type { GameCue } from "./index";
import * as electric from "./electric";
import { CHARGE, createListener, type GameSound } from "./events";
import * as foley from "./foley";
import { createLoops, near, sideOf } from "./loops";
import * as music from "./music";
import { clamp, Dial, hiss, makeGrit, makeNoise, makeRoom, spot, vary, type Stage } from "./synth";
import * as voices from "./voices";

/** Loops and ambience follow the game this often; one-shot sounds are never late by a frame. */
const MIX_EVERY = 1 / 30;
/** A hidden token is heard from this close, in meters: a hint for who listens, not an arrow. */
const CALL_REACH = 7;
/** The place stays under the footsteps: they are what the ear should follow. */
const BED = 0.42;
const OPEN_AIR = 14000;
/** Behind a veil the world outside goes dull. */
const BEHIND_VEIL = 480;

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
    cue(name: GameCue, late = 0) {
      const at = ctx.currentTime + 0.01;
      if (late > 0.4) return; // better nothing than out of time
      if (name === "break") electric.breakLight(stage, spot(stage, { pan: 0.25, gain: 0.8, room: 0.4 }), at);
      if (name === "startle") voices.startle(stage, spot(stage, { pan: -0.2, gain: 0.7, room: 0.35 }), at);
      if (name === "flight") music.flight(stage, spot(stage, { gain: 0.8, room: 0.6 }), at);
      if (name === "land") foley.land(stage, spot(stage, { gain: 0.8, room: 0.4 }), at, "under-page", 8);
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
  const bed = ctx.createGain();
  const hood = ctx.createBiquadFilter();
  dry.connect(desk.dry);
  wet.connect(desk.wet);
  hood.type = "lowpass";
  hood.frequency.value = OPEN_AIR;
  bed.connect(hood).connect(dry);
  bed.gain.value = 0;
  const s: Stage = { ...desk, dry, wet };
  const place = createAmbience(s, bed, level);
  const loops = createLoops(s, dry, level);
  const listen = createListener(level);
  const bedLevel = new Dial(bed.gain, 0.4);
  const hoodLid = new Dial(hood.frequency, 0.25);

  let mixed: { view: GameView; at: number } | null = null;
  let quietUntil = 0;
  let ended = false;
  let strainIn = 0;
  let nextCall = 0;

  const play = (e: GameSound, view: GameView, at: number) => {
    const g = view.gufi;
    const his = (gain = 1, wetness = 0.13) => spot(s, { gain, room: wetness });
    /** Somewhere in the level: quieter and to the side as it is farther. Null: too far to hear. */
    const there = (x: number, gain = 1, reach?: number) => {
      const v = near(x - g.x, reach);
      return v > 0.01 ? spot(s, { pan: sideOf(x - g.x), gain: gain * v, room: 0.2 + (1 - v) * 0.3 }) : null;
    };
    const far = (x: number, sound: (out: AudioNode) => void, gain?: number, reach?: number) => {
      const out = there(x, gain, reach);
      if (out) sound(out);
    };
    switch (e.kind) {
      case "step":
        foley.step(s, his(1.15), at, e.floor, e.push);
        if (e.push && --strainIn <= 0) {
          strainIn = Math.round(vary(4, 8));
          voices.strain(s, his(0.6), at + 0.04);
        }
        break;
      case "jump": foley.jump(s, his(1.5), at); break;
      case "land": foley.land(s, his(1.15, 0.2), at, e.floor, e.speed); break;
      case "boxLand": far(e.x, (o) => foley.boxLand(s, o, at, e.speed)); break;
      case "token": music.token(s, spot(s, { pan: sideOf(e.x - g.x), room: 0.5 }), at, e.count); break;
      case "caught":
        voices.caught(s, his(0.8, 0.4), at);
        quietUntil = at + 1.1;
        break;
      case "back": voices.back(s, his(0.8, 0.3), at); break;
      case "light": electric.lightUp(s, his(0.9, 0.5), at); break;
      case "charge": far(e.x, (o) => electric.charge(s, o, at, e.tall, CHARGE)); break;
      case "zap": far(e.x, (o) => electric.zap(s, o, at, e.tall), 0.8); break;
      case "crack": far(e.x, (o) => foley.crack(s, o, at), 2); break;
      case "crumbled": far(e.x, (o) => foley.crumbled(s, o, at)); break;
      case "plate": far(e.x, (o) => foley.plate(s, o, at, e.down), 1, 20); break;
      case "doorStop": far(e.x, (o) => foley.doorStop(s, o, at, e.open), 1, 20); break;
      case "switch": electric.toggle(s, spot(s, { pan: sideOf(e.x - g.x), gain: 0.85, room: 0.3 }), at, e.on); break;
      case "veil": foley.veil(s, his(1, 0.2), at, e.open); break;
      case "dock": far(e.x, (o) => foley.dock(s, o, at)); break;
      case "darkWakes":
        electric.bulb(s, spot(s, { pan: -0.7, gain: 0.8, room: 0.8 }), at);
        hiss(s, spot(s, { pan: -0.4, room: 0.7 }), { at, color: "brown", filter: "lowpass", freq: 90, to: 420, gain: 0.7, attack: 0.9, decay: 0.8 });
        break;
      case "lamp": far(e.x, (o) => electric.bulb(s, o, at + vary(0, 0.05)), 0.75, 24); break;
      case "darkGone":
        // light it cannot put out: the noise stops as if a door had closed
        if (!g.dead) music.chime(s, his(1, 0.9), at + 0.5, 74, 0.07, 3);
        quietUntil = at + 2.2;
        break;
      case "eating":
        ended = true;
        voices.munch(s, spot(s, { pan: 0.15, gain: 0.55, room: 0.15 }), at, view.bobby.joy, EAT_TIME);
        break;
      case "happy":
        ended = true;
        music.finale(s, spot(s, { gain: 0.9, room: 0.5 }), at + 0.1, view.bobby.joy);
        break;
    }
  };

  const callToken = (view: GameView, now: number) => {
    if (now < nextCall) return;
    const { x, y } = view.gufi;
    let best = CALL_REACH, dx = 0;
    level.tokens.forEach((t, i) => {
      const d = Math.hypot(t.x - x, t.y - y);
      if (!view.tokens[i]?.taken && d < best) [best, dx] = [d, t.x - x];
    });
    if (best >= CALL_REACH) return;
    const close = 1 - best / CALL_REACH;
    const out = spot(s, { pan: clamp(dx / 4, -0.85, 0.85), gain: 0.35 + close * 0.65, room: 0.9 - close * 0.4 });
    music.call(s, out, now + 0.02, view.tokens.filter((t) => t.taken).length);
    nextCall = now + vary(3.2, 5.2) - close * 1.2;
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
      const quiet = now < quietUntil || view.gufi.dead;
      const target = BED * (quiet ? 0.08 : 1) * (quiet ? 1 : (0.22 + 0.78 * view.light) * (1 - dread * 0.75) * (ended ? 0.35 : 1));
      bedLevel.to(target, now, quiet ? 0.07 : 0.9);
      hoodLid.to(view.veils?.some((v) => v.open) ? BEHIND_VEIL : OPEN_AIR, now);
      if (!quiet && !ended && view.light === 1 && dread === 0) callToken(view, now);
      place.move(view.gufi.x, now, quiet || ended ? 0 : clamp(view.light - dread * 2, 0, 1));
    },
    stop() {
      const now = ctx.currentTime;
      dry.gain.setTargetAtTime(0, now, 0.08);
      wet.gain.setTargetAtTime(0, now, 0.08);
      loops.stop(now + 0.5);
      place.stop(now + 0.5);
      setTimeout(() => {
        dry.disconnect();
        wet.disconnect();
      }, 900);
    },
  };
}
