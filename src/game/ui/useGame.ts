"use client";
import { useEffect, useRef, type RefObject } from "react";
import { createClock } from "../core/loop";
import { createSim, NO_INPUT, respawn, snapshot, step, tokensTaken, type Input } from "../core/sim";
import { bindKeyboard } from "../input/keyboard";
import { FIRST_LEVEL } from "../levels/first";
import { createRenderer } from "../render";

const MAX_DPR = 1.5;

type Spot = { x: number; y: number; size: number };
type Options = {
  dark: boolean;
  checkpoint: number;
  /** False while the opening still plays over the canvas: nothing pressed reaches the game. */
  ready: boolean;
  onPlace: (gufi: Spot) => void;
  onStatus: (s: GameStatus) => void;
};

/** `lit`: the light is on, or already coming up. */
export type GameStatus = { lit: boolean; tokens: number; ended: boolean };

/** Runs the game on `canvas`: one simulation, one frame loop, React only hears about `GameStatus`. */
export function useGame(canvas: RefObject<HTMLCanvasElement | null>, options: Options) {
  const touch = useRef<Input>({ ...NO_INPUT });
  const live = useRef(options);
  useEffect(() => { live.current = options; });
  const { dark, checkpoint } = options;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const keys: Input = { ...NO_INPUT };
    const fingers = touch.current;
    const sim = createSim(FIRST_LEVEL, { dark });
    if (checkpoint > 0) {
      sim.checkpoint = Math.min(checkpoint, FIRST_LEVEL.checkpoints.length - 1);
      respawn(sim);
    }
    const renderer = createRenderer(el, FIRST_LEVEL, {
      quality: window.matchMedia("(pointer: coarse)").matches ? "low" : "high",
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    let prev = snapshot(sim);
    let next = prev;
    let told = "";
    const advance = createClock(() => {
      step(sim, !live.current.ready ? NO_INPUT : { left: keys.left || fingers.left, right: keys.right || fingers.right, jump: keys.jump || fingers.jump });
      prev = next;
      next = snapshot(sim);
    });

    const fit = () => renderer.resize(el.clientWidth, el.clientHeight, Math.min(MAX_DPR, window.devicePixelRatio || 1));
    fit();
    live.current.onPlace(renderer.locate(next));
    const size = new ResizeObserver(fit);
    size.observe(el);
    const unbind = bindKeyboard(window, keys);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      const alpha = advance(dt);
      renderer.draw(prev, next, alpha, dt);
      const status = { lit: next.light > 0, tokens: tokensTaken(sim), ended: next.bobby.mood === "happy" };
      const key = JSON.stringify(status);
      if (key !== told) {
        told = key;
        live.current.onStatus(status);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      unbind();
      Object.assign(fingers, NO_INPUT);
      renderer.dispose();
    };
  }, [canvas, dark, checkpoint]);

  return touch;
}
