"use client";
import { useEffect, useRef, type RefObject } from "react";
import { createClock } from "../core/loop";
import { createSim, respawn, snapshot, step, tokensTaken, type Sim } from "../core/sim";
import { reunionOf } from "../core/reunion";
import { RELIGHT_TIME, STEP } from "../core/tuning";
import type { Spot } from "../core/types";
import { gameAudio } from "../audio";
import { bindKeyboard } from "../input/keyboard";
import { createPresses, type Presses } from "../input/presses";
import { JOURNEY } from "../levels/journey";
import { PROWL_FLIES, SPITS } from "../render/prowl";
import { createRenderer } from "../render";
import { CLOSE_S, homeward, type Leaving } from "./home";
import { readProgress, writeProgress, type Progress } from "./progress";

const MAX_DPR = 1.5;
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
  /** The opening: where he is on the screen now. */
  /** The slow opening goes and sees this spot first. */
  light: { x: number; y: number } | null;
  onMove: (gufi: Spot, seconds: number) => void;
  onLand: () => void;
  onStatus: (s: GameStatus) => void;
  /** It could not get ready. */
  onFail: () => void;
  /** He is back beside the site's name. */
  onHome: () => void;
};

/** `moved`: he has left the place where he started. */
export type GameStatus = { moved: boolean; tokens: number; ended: boolean; hint: Hint; paused: boolean; checkpoint: number; leaving: Leaving };

/** Nobody is told what to do. Only who seems lost sees the keys, as a drawing, for a moment. */
export type Hint = "walk" | "jump" | null;
const LOST_S = 6; // standing at the start
const STUCK_S = 1.6; // walking against something without ever having jumped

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
    let jumped = false;
    let lost = 0;
    let stuck = 0;
    let paused = false;
    let relit = false;
    let home: { corner: Spot; since: number; swapped: boolean } | null = null;
    const mark = () => `${sim.checkpoint}/${tokensTaken(sim)}/${sim.view.ending === 1}`;
    let saved = mark();
    // walking on without choosing "continue" must not cost anyone a longer way already made
    let farthest = indexOf(readProgress());
    const advance = createClock(() => {
      const a = keys.take(), b = fingers.take();
      step(sim, { left: a.left || b.left, right: a.right || b.right, jump: a.jump || b.jump });
      const g = sim.view.gufi;
      jumped ||= g.vy > 4;
      const against = !g.dead && (a.left || a.right || b.left || b.right) && g.grounded && Math.abs(g.vx) < 0.1 && !g.pushing;
      stuck = against ? stuck + STEP : 0;
      lost = g.vx === 0 ? lost + STEP : 0;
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
      again: () => { writeProgress(null); farthest = -1; replace(createSim(JOURNEY)); gameAudio.start(JOURNEY); },
      resume: () => {
        const p = readProgress();
        const fresh = createSim(JOURNEY);
        if (p) startAt(fresh, p);
        farthest = -1;
        replace(fresh);
      },
      leave: (corner) => { home ??= { corner, since: 0, swapped: false }; },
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
    const onHide = () => { if (document.hidden && live.current.ready) controls.current?.pause(true); };
    document.addEventListener("visibilitychange", onHide);

    // the graphics card let go of the canvas (iOS does, short of memory): wait for it, not for long
    let lostFor: ReturnType<typeof setTimeout> | undefined;
    let wasPaused = false;
    const onLost = () => {
      wasPaused = paused;
      controls.current?.pause(true);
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
      if (arriving && !paused) {
        const light = live.current.light ?? undefined;
        const spot = renderer.arrive(from!, since, light);
        const before = since;
        since += Math.min(dt, 0.05); // a hiccup must not make him jump ahead
        live.current.onMove(spot, since);
        if (light) SPITS.forEach((at, i) => {
          if (before < at && since >= at) {
            gameAudio.cue("flicker");
            if (i === 0) gameAudio.cue("startle");
          }
        });
        if (!flying && (light ? since > PROWL_FLIES : Math.hypot(spot.x - from!.x, spot.y - from!.y) > 6)) {
          flying = true;
          gameAudio.cue("flight");
        }
        if (spot.landed) {
          arriving = false;
          live.current.onLand();
        }
      }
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
        hint: sim.endingFor !== null ? null : !moved && lost > LOST_S ? "walk" : !jumped && stuck > STUCK_S ? "jump" : null,
        paused, checkpoint: sim.checkpoint, leaving: trip?.stage ?? null,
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
