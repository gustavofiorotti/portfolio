import { makeNoise, makeRoom, spot, type Stage } from "./synth";
import { RECIPES, type Recipe, type Sound } from "./recipes";

/** The site speaks lower than the game. */
const LEVEL = 0.6;
/** The same sound never twice this close (s): it would only get louder. */
const GAP = 0.05;

export type Engine = ReturnType<typeof createEngine>;

/** The mixing desk. Works on any context, so the sounds can also be rendered to a buffer and measured. */
export function createEngine(ctx: BaseAudioContext, output: AudioNode = ctx.destination) {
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
  master.connect(limiter).connect(output);
  const stage: Stage = { ctx, noise: makeNoise(ctx), dry: master, wet: room };
  let mouth: { name: Sound; level: GainNode; until: number } | null = null;
  const last = new Map<Sound, number>();

  const shut = (at: number) => {
    mouth?.level.gain.setTargetAtTime(0, at, 0.025);
    mouth = null;
  };

  return {
    play(name: Sound, amount = 1) {
      const at = ctx.currentTime + 0.005;
      if (at - (last.get(name) ?? -1) < GAP) return;
      const { gain, room: share, voice, polite, make }: Recipe = RECIPES[name];
      if (polite && mouth && mouth.until > at) return;
      last.set(name, at);
      const out = spot(stage, { gain, room: share });
      if (voice) {
        shut(at);
        mouth = { name, level: out, until: at + voice };
      }
      make(stage, out, at, amount);
    },
    /** Stops `name` if it is what Bobby is saying. */
    hush(name: Sound) {
      if (mouth?.name === name) shut(ctx.currentTime);
    },
    mute(on: boolean) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(on ? 0 : LEVEL, ctx.currentTime, 0.03);
    },
  };
}
