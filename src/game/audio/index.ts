import { speakers } from "@/lib/sound/speakers";
import type { GameView, LevelData } from "../core/types";
import type { Engine } from "./engine";
import { isMuted, onMuted } from "./muted";

/**
 * Moments outside the simulation: the opening, and the light coming back. yank: each blow of Bobby on the
 * switch; clink: on the lamp of the phone. break: it comes off the wall (the pieces land 0.5 to 0.9 s later). lamp: the same moment on the
 * phone, all glass. flicker: each dip of the light. dark: the last light goes. startle: Gufi sees
 * it. spark: it runs down the torn wire. ember: the same spark falls into the game and melts into its floor. flight and land: he leaves the header and arrives. relight, at
 * the end: the light runs back along the wire, right to left (`lasts`: seconds until it arrives).
 */
export type GameCue = "yank" | "clink" | "break" | "lamp" | "flicker" | "dark" | "startle" | "spark" | "ember" | "flight" | "land" | "relight";

const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
/** With nothing to play for this long, the audio of the device is let go. */
const IDLE_MS = 6000;

/**
 * The sound of the game. This file is all the page carries: the sounds themselves are downloaded by
 * `arm`. Silent until the visitor touches something, as browsers (and good manners) ask, and on
 * iPhone it obeys the silent switch and does not stop the music that was playing.
 */
function createGameAudio() {
  let ctx: AudioContext | null = null;
  let engine: Engine | null = null;
  let loading: Promise<void> | null = null;
  let level: LevelData | null = null;
  let armed = false;
  let paused = false;
  /** What the last cue still has to say, so that closing the game does not cut it. */
  let busyUntil = 0;
  let idle: ReturnType<typeof setTimeout> | undefined;
  let early: { name: GameCue; lasts?: number; at: number }[] = [];

  const quiet = () => isMuted() || paused || document.hidden;

  const rest = (after: number) => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (!level || quiet()) void ctx?.suspend().catch(() => {});
    }, after);
  };

  const wake = () => {
    if (!ctx || quiet()) return;
    clearTimeout(idle);
    // "interrupted" (a call, Siri) is a state of Safari alone
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    if (!level) rest(IDLE_MS);
  };

  const gesture = () => {
    if (!ctx) {
      const Context = window.AudioContext;
      if (!Context) return;
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      try {
        ctx = new Context({ latencyHint: "interactive" });
      } catch {
        return;
      }
      build();
    }
    wake();
  };

  function build() {
    if (engine || !ctx || !create) return;
    engine = create(ctx, speakers(ctx));
    if (isMuted() || paused) engine.master.to(0, ctx.currentTime);
    if (level) engine.start(level);
    for (const { name, lasts, at } of early) engine.cue(name, lasts, (performance.now() - at) / 1000);
    early = [];
  }
  let create: typeof import("./engine").createEngine | null = null;

  const hidden = () => (document.hidden ? rest(0) : wake());

  /** Volume first, then the device: stopping it freezes every sound where it is, to go on from there. */
  const settle = () => {
    if (!ctx || !engine) return;
    const off = isMuted() || paused;
    engine.master.to(off ? 0 : 1, ctx.currentTime);
    if (off) rest(250);
    else wake();
  };
  onMuted(settle);

  const arm = () => {
    if (typeof window === "undefined") return;
    if (!armed) {
      armed = true;
      for (const g of GESTURES) window.addEventListener(g, gesture, { capture: true, passive: true });
      document.addEventListener("visibilitychange", hidden);
      // whoever has already clicked somewhere on the page need not do it again
      if (navigator.userActivation?.hasBeenActive) gesture();
    }
    loading ??= import("./engine").then(
      (m) => {
        create = m.createEngine;
        build();
      },
      () => { loading = null; }, // no network: the game goes on without sound
    );
  };

  const disarm = () => {
    if (!armed) return;
    armed = false;
    for (const g of GESTURES) window.removeEventListener(g, gesture, { capture: true });
    document.removeEventListener("visibilitychange", hidden);
  };

  return {
    /** Gets the sound ready and waits for the next gesture. Call it as early as the game is certain. */
    arm,
    /** A new game on this level; also for playing again. */
    start(next: LevelData) {
      arm();
      level = next;
      paused = false;
      engine?.start(next);
      settle();
    },
    /** Once per drawn frame, with the newest state. */
    frame(view: GameView) {
      if (engine && ctx?.state === "running") engine.frame(view);
    },
    cue(name: GameCue, lasts?: number) {
      if (typeof window === "undefined" || isMuted()) return;
      if (!engine) {
        early.push({ name, lasts, at: performance.now() });
        return;
      }
      wake();
      busyUntil = performance.now() + (name === "relight" ? (lasts ?? 5) + 4 : 2) * 1000;
      engine.cue(name, lasts);
    },
    /** Silence that keeps its place: the ambience goes on from where it was. */
    setPaused(on: boolean) {
      if (on === paused) return;
      paused = on;
      settle();
    },
    /** The game closed: fades out and lets the device sleep. */
    stop() {
      level = null;
      early = [];
      paused = false;
      engine?.stop();
      disarm();
      settle();
      if (!isMuted()) rest(Math.max(1000, busyUntil - performance.now()));
    },
  };
}

export const gameAudio = createGameAudio();
