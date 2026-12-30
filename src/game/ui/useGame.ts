"use client";
import { useEffect, useRef, type RefObject } from "react";
import { createCall, QUIET } from "../core/call";
import { createLesson, type Hint } from "../core/lesson";
import { createClock } from "../core/loop";
import { createSim, respawn, snapshot, step, tokensTaken, type Sim } from "../core/sim";
import { reunionOf } from "../core/reunion";
import { RELIGHT_TIME } from "../core/tuning";
import type { Spot } from "../core/types";
import { gameAudio } from "../audio";
import { bindKeyboard } from "../input/keyboard";
import { createPresses, type Presses } from "../input/presses";
import { JOURNEY } from "../levels/journey";
import { PROWL_CUES, SPARK_IN } from "../render/prowl";
import { createRenderer } from "../render";
import { CLOSE_S, homeward, type Leaving } from "./home";
import { readProgress, writeProgress, type Progress } from "./progress";

const MAX_DPR = 1.5;
/** The first of the light: about a second after he lands, he is seen, and so is what moves him. The rest takes many more. */
const LIT = 0.08;
const CONTEXT_MAX_MS = 5000;

type Options = {
  dark: boolean;
  checkpoint: number;
  /** Where the header's Gufi is: the opening starts from there. Null: straight into the game. */
  from: Spot | null;
  /** False while Bobby is still at it: the game gets ready behind the page, unseen and still. */
  running: boolean;
  /** False while the opening still plays over the canvas: nothing pressed reaches the game. */
  ready: boolean;
  /** The canvas has drawn its first frame. */
  onPlace: () => void;
  /** Where the light was: the opening goes and sees it first. */
  light: { x: number; y: number; glass?: boolean } | null;
  /** The opening: where he is on the screen now. */
  onMove: (gufi: Spot, seconds: number) => void;
  onLand: () => void;
  onStatus: (s: GameStatus) => void;
  /** It could not get ready. */
  onFail: () => void;
  /** He is back beside the site's name. */
  onHome: () => void;
};

/** `moved`: he has left the place where he started. */
export type GameStatus = { moved: boolean; tokens: number; ended: boolean; hints: Hint[]; paused: boolean; /** He left behind a box he cannot do without. */ stranded: boolean; checkpoint: number; leaving: Leaving; /** There is enough light to see the buttons by. */ lit: boolean; /** Bobby calls from far away. */ calling: boolean };

export type GameControls = {
  /** Back to the last checkpoint, on purpose. */
  back(): void;
  again(): void;
  /** Stops the game's time and its sound, and lets go of every key; the picture stays. */
  pause(on: boolean): void;
  /** From where the last visit stopped. */
  resume(): void;
  /** Flies him back to `corner`, his place on the page; `onHome` when he is there. */
  leave(corner: Spot): void;
};

const indexOf = (p: Progress | null) => (p ? JOURNEY.checkpoints.findIndex((c) => c.id === p.checkpoint) : -1);

function startAt(sim: Sim, p: Progress) {
  sim.checkpoint = Math.max(0, indexOf(p));
  sim.circuits = p.circuits;
  sim.view.tokens.forEach((t) => { t.taken = p.tokens.includes(t.id); });
  respawn(sim);
}

const progressOf = (sim: Sim): Progress => ({
  checkpoint: JOURNEY.checkpoints[sim.checkpoint].id,
  circuits: sim.circuits,
  tokens: sim.view.tokens.filter((t) => t.taken).map((t) => t.id),
});

/** Runs the game on `canvas`: one simulation, one frame loop, React only hears about `GameStatus`. */
export function useGame(canvas: RefObject<HTMLCanvasElement | null>, options: Options) {
  const touch = useRef<Presses>(createPresses());
  const controls = useRef<GameControls | null>(null);
  const live = useRef(options);
  useEffect(() => { live.current = options; });
  const { dark, checkpoint } = options;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const keys = createPresses();
    const fingers = touch.current;
    let sim = createSim(JOURNEY, { dark });
    if (checkpoint > 0) {
      sim.checkpoint = Math.min(checkpoint, JOURNEY.checkpoints.length - 1);
      // out of production: ?jogo=99&tokens=7 shows the end as it is with seven of them
      const given = process.env.BOBBY_METER ? Number(new URLSearchParams(location.search).get("tokens")) : 0;
      sim.view.tokens.forEach((t, i) => { t.taken = i < given; });
      respawn(sim);
    }
    const renderer = createRenderer(el, JOURNEY, {
      quality: window.matchMedia("(pointer: coarse)").matches ? "low" : "high",
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    let prev = snapshot(sim);
    let next = prev;
    let told = "";
    // only at the very start: who comes back to a later place knows the keys
    const newcomer = checkpoint === 0;
    let lesson = createLesson(JOURNEY.solids);
    let hints: Hint[] = [];
    let listen = createCall();
    let busy = false;
    let paused = false;
    let relit = false;
    let home: { corner: Spot; since: number; swapped: boolean } | null = null;
    /** From the start again: the dark closes round them, and the opening's fall into the game is played once more. */
    let again: { since: number; swapped: boolean } | null = null;
    const mark = () => `${sim.checkpoint}/${tokensTaken(sim)}/${sim.view.ending === 1}`;
    let saved = mark();
    // walking on without choosing "continue" must not cost anyone a longer way already made
    let farthest = indexOf(readProgress());
    const advance = createClock(() => {
      const a = keys.take(), b = fingers.take();
      const input = { left: a.left || b.left, right: a.right || b.right, jump: a.jump || b.jump };
      busy = input.left || input.right || input.jump;
      step(sim, input);
      hints = newcomer && sim.checkpoint === 0 ? lesson(input, sim.view.gufi) : [];
      prev = next;
      next = snapshot(sim);
    });
    const replace = (fresh: Sim) => {
      // one more than before: the camera cuts there instead of travelling
      fresh.view.respawns = sim.view.respawns + 1;
      sim = fresh;
      prev = next = snapshot(sim);
      fingers.release(); // the buttons may have gone away under a finger
      saved = mark();
    };
    controls.current = {
      pause: (on) => {
        paused = on;
        keys.release();
        fingers.release();
        gameAudio.setPaused(on);
      },
      back: () => { if (sim.endingFor === null) respawn(sim); },
      again: () => {
        controls.current?.pause(false);
        again ??= { since: 0, swapped: false };
      },
      resume: () => {
        const p = readProgress();
        const fresh = createSim(JOURNEY);
        if (p) startAt(fresh, p);
        farthest = -1;
        replace(fresh);
      },
      leave: (corner) => { if (!again) home ??= { corner, since: 0, swapped: false }; },
    };

    const fit = () => renderer.resize(el.clientWidth, el.clientHeight, Math.min(MAX_DPR, window.devicePixelRatio || 1));
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    const unbind = bindKeyboard(window, keys);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyR" && !e.metaKey && !e.ctrlKey && !e.repeat && live.current.ready) controls.current?.back();
    };
    window.addEventListener("keydown", onKey);
    // someone who left the tab comes back to a game that waited
    // but not in the middle of starting again: there is no menu there to go on from. Its frames stop
    // by themselves out of sight, so only its sound has to be held
    let hushed = false;
    const onHide = () => {
      if (document.hidden && live.current.ready && !again) controls.current?.pause(true);
      else if (document.hidden ? again : hushed) gameAudio.setPaused((hushed = document.hidden));
    };
    document.addEventListener("visibilitychange", onHide);

    // the graphics card let go of the canvas (iOS does, short of memory): wait for it, not for long
    let lostFor: ReturnType<typeof setTimeout> | undefined;
    let wasPaused = false;
    const onLost = () => {
      wasPaused = paused;
      if (!again) controls.current?.pause(true);
      lostFor = setTimeout(() => live.current.onFail(), CONTEXT_MAX_MS);
    };
    const onRestored = () => {
      clearTimeout(lostFor);
      // whoever had paused, or is in another tab, goes on when they want
      if (!wasPaused && !document.hidden) controls.current?.pause(false);
    };
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", onRestored);

    let prepared = false;
    let gone = false;
    Promise.resolve(renderer.prepare?.()).then(
      () => { prepared = true; },
      () => { if (!gone) live.current.onFail(); },
    );
    let begun = false;
    let from: Spot | null = null;
    let arriving = false;
    let flying = false;
    let since = 0;
    let placed = false;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      try {
        tick(now);
      } catch (error) {
        console.error(error);
        live.current.onFail(); // a frozen picture would trap whoever is playing
      }
    };
    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      if (!prepared || !live.current.running) {
        frame = requestAnimationFrame(loop);
        return;
      }
      if (!begun) {
        begun = true;
        from = live.current.from;
        arriving = from !== null;
        gameAudio.start(JOURNEY);
      }
      // the game's own time starts when he lands
      const alpha = arriving || paused || home?.swapped ? 1 : advance(dt);
      const trip = home && homeward((home.since += Math.min(dt, 0.05)));
      if (home && trip) {
        if (!home.swapped && home.since >= CLOSE_S) {
          home.swapped = true;
          replace(createSim(JOURNEY, { dark: true }));
          gameAudio.cue("flight");
        } else if (home.swapped && trip.stage !== "closing") renderer.home(home.corner, trip.left);
      }
      if (again && !again.swapped && (again.since += Math.min(dt, 0.05)) >= CLOSE_S) {
        again.swapped = true;
        writeProgress(null);
        farthest = -1;
        replace(createSim(JOURNEY, { dark: true }));
        lesson = createLesson(JOURNEY.solids);
        hints = [];
        listen = createCall();
        gameAudio.start(JOURNEY);
        // from the spark on; until he falls in after it he waits far out of the picture, to its right
        from = { x: el.clientWidth * 3, y: el.clientHeight + 32, size: 40 };
        since = SPARK_IN - 0.3;
        arriving = true;
      }
      if (arriving && !paused) {
        const light = again ? from! : (live.current.light ?? undefined);
        const spot = renderer.arrive(from!, since, light);
        const before = since;
        since += Math.min(dt, 0.05); // a hiccup must not make him jump ahead
        if (!again) live.current.onMove(spot, since);
        if (light) for (const [at, cue] of PROWL_CUES) if (before < at && since >= at) gameAudio.cue(cue);
        if (!light && !flying && Math.hypot(spot.x - from!.x, spot.y - from!.y) > 6) {
          flying = true;
          gameAudio.cue("flight");
        }
        if (spot.landed) {
          arriving = false;
          if (again) again = null;
          else live.current.onLand();
        }
      }
      // only where it all starts, once he is down
      const call = !dark || arriving || home ? QUIET : listen(paused ? 0 : Math.min(dt, 0.05), next, busy);
      renderer.hear?.(call);
      renderer.draw(prev, next, alpha, dt);
      gameAudio.frame(next);
      if (prev.ending === 0 && next.ending > 0 && !relit) gameAudio.cue("relight", RELIGHT_TIME);
      relit = next.ending > 0;
      if (!placed) {
        placed = true;
        live.current.onPlace();
      }
      const moved = sim.checkpoint > 0 || Math.abs(next.gufi.x - JOURNEY.start.x) > 1;
      const status: GameStatus = {
        moved, tokens: tokensTaken(sim), ended: sim.endingFor !== null && sim.endingFor >= reunionOf(tokensTaken(sim)).end,
        // which way to walk is said as soon as he can be seen; a jump he needs, always
        hints: next.light >= LIT ? hints : hints.filter((h) => h === "jump"),
        paused, stranded: next.stranded, checkpoint: sim.checkpoint, leaving: trip?.stage ?? (again ? (again.swapped ? "entering" : "closing") : null), lit: next.light >= LIT, calling: call.speaking,
      };
      const key = JSON.stringify(status);
      if (key !== told) {
        told = key;
        live.current.onStatus(status);
      }
      if (trip?.over) return live.current.onHome();
      if (mark() !== saved) {
        saved = mark();
        if (next.ending === 1) writeProgress(null);
        else if (sim.checkpoint >= farthest) writeProgress(progressOf(sim));
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      clearTimeout(lostFor);
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onRestored);
      unbind();
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
      fingers.release();
      controls.current = null;
      gameAudio.stop();
      renderer.dispose();
    };
  }, [canvas, dark, checkpoint]);

  return { touch, controls };
}
