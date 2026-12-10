"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { PressRequest } from "./press";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";

type Pointer = { lastMove: number };
type Signals = { pointer: MutableRefObject<Pointer>; press: MutableRefObject<PressRequest>; th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; greet: MutableRefObject<number> };

/** Something is happening: a throw, a layout move, the pointer moved lately, a press, a greeting. */
export function isBusy({ pointer, press, th, layout, greet }: Signals, now: number): boolean {
  return th.current.mode !== "home" || layout.current.moving || now - pointer.current.lastMove < 2500 || press.current.pending > 0 || now - press.current.at < 4000 || now < greet.current;
}

/** A frame drawn this recently (ms) means the busy chain is alive: frames are asking for the next. */
const ALIVE = 100;

/** Idle pace (ms between frames): about 24 fps while he just floats, one a second with reduced motion. */
export const idleGap = (still: boolean) => (still ? 1000 : 1000 / 24);

/**
 * Drives rendering on demand: every display frame while something happens (pointer moving, a
 * press, a mood, a throw), about 24 fps when he just floats, nothing with reduced motion except
 * reactions. While busy, each frame asks for the next one from inside the frame, which keeps R3F's
 * demand loop on every display frame (a rAF loop of our own calling invalidate() made R3F skip
 * every other one: about 40 fps on a 60 Hz screen, the bug the footer's Gufi had). A light rAF
 * watcher only starts that chain and paces the idle frames.
 */
export function FrameDriver({ pointer, press, still, th, layout, greet }: { pointer: MutableRefObject<Pointer>; press: MutableRefObject<PressRequest>; still: boolean; th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; greet: MutableRefObject<number> }) {
  const invalidate = useThree((s) => s.invalidate);
  const lastBusyFrame = useRef(-Infinity);

  useFrame(() => {
    const now = performance.now();
    if (!isBusy({ pointer, press, th, layout, greet }, now)) return;
    lastBusyFrame.current = now;
    invalidate(); // the next frame, from inside this one
  });

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const watch = (now: number) => {
      raf = requestAnimationFrame(watch);
      if (now - lastBusyFrame.current < ALIVE) return; // the frames drive themselves
      if (isBusy({ pointer, press, th, layout, greet }, now) || now - last >= idleGap(still)) {
        last = now;
        invalidate();
      }
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, still, pointer, press, th, layout, greet]);
  return null;
}
