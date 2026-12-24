import { makeNoise, makeRoom, spot, type Stage } from "./synth";
import { createPurr, RECIPES, type Sound } from "./recipes";

/** The site speaks lower than the game. */
const LEVEL = 0.6;
/** The same sound never twice this close (s): it would only get louder. */
const GAP = 0.05;

export type Engine = ReturnType<typeof createEngine>;

/** The mixing desk. Works on any context, so the sounds can also be rendered to a buffer and measured. */
export function createEngine(ctx: BaseAudioContext) {
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  const room = ctx.createConvolver();
  limiter.threshold.value = -10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  master.gain.value = LEVEL;
  room.buffer = makeRoom(ctx);
  room.connect(master);
  master.connect(limiter).connect(ctx.destination);
  const stage: Stage = { ctx, noise: makeNoise(ctx), dry: master, wet: room };
  const purr = createPurr(stage);
  const last = new Map<Sound, number>();

  return {
    play(name: Sound, amount = 1) {
      const at = ctx.currentTime + 0.005;
      if (at - (last.get(name) ?? -1) < GAP) return;
      last.set(name, at);
      if (name === "purr") return purr.go(at);
      if (name === "poke") purr.hush(at); // hit in the middle of a stroke
      const { gain, room: share, make } = RECIPES[name];
      make(stage, spot(stage, { gain, room: share }), at, amount);
    },
    mute(on: boolean) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(on ? 0 : LEVEL, ctx.currentTime, 0.03);
    },
  };
}
