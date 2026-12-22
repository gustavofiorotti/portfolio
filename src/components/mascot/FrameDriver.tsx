"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { PressRequest } from "./press";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";
import { chokes, createChoke, TUCK } from "./phone";
import { ZZZ_AFTER } from "./sleep";

type Pointer = { lastMove: number };
type Signals = { pointer: MutableRefObject<Pointer>; press: MutableRefObject<PressRequest>; th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; greet: MutableRefObject<number> };

/** Something is happening: a throw, a layout move, the pointer moved lately, a press, a greeting. */
export function isBusy({ pointer, press, th, layout, greet }: Signals, now: number): boolean {
  return th.current.mode !== "home" || layout.current.moving || now - pointer.current.lastMove < 2500 || press.current.pending > 0 || now - press.current.at < 4000 || now < greet.current;
}

/** Phones: on his way under the footer, or back up. */
const tucking = (L: Layout) => Boolean(L.phone) && Math.abs(L.walk - (L.tuck ? -TUCK : 0)) > 0.02;

const resizing = (L: Layout, now: number) => Boolean(L.phone) && now - (L.resizedAt ?? -Infinity) < RESIZE_FOLLOW;

/** A frame drawn this recently (ms) means the busy chain is alive: frames are asking for the next. */
const ALIVE = 100;

const SCROLL_REST = 160; // ms without a scroll event before he moves again
const RESIZE_FOLLOW = 250; // ms of frames after the screen changes size
const NAP_FRAMES = 8000; // ms he is seen asleep before the frames stop
const PHONE_IDLE = 1000 / 15;

/**
 * On a phone he costs nothing when he can: frozen while the page scrolls, and once he is under the
 * footer or has been asleep for a while. Any touch, scroll or press of the switch wakes him.
 */
export function rests({ pointer, press, th, layout, greet }: Signals, now: number): boolean {
  const L = layout.current;
  if (!L.phone || th.current.mode !== "home" || press.current.pending > 0 || now - press.current.at < 4000) return false;
  if (now - (L.resizedAt ?? -Infinity) < RESIZE_FOLLOW) return false; // his corner moved with the browser bar
  if (now - (L.scrolledAt ?? -Infinity) < SCROLL_REST) return true;
  if (tucking(L) || now < greet.current) return false;
  return Boolean(L.tuck) || now - pointer.current.lastMove > ZZZ_AFTER * 1000 + NAP_FRAMES;
}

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
export function FrameDriver({ pointer, press, still, th, layout, greet, onChoke }: Signals & { still: boolean; onChoke?: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const lastBusyFrame = useRef(-Infinity);

  const choke = useRef(createChoke());
  const probe = useRef(0);
  useEffect(() => () => cancelAnimationFrame(probe.current), []);

  useFrame(() => {
    const now = performance.now();
    // phones: how late the screen's next frame comes after each one of his, busy or idle
    if (onChoke && !probe.current) {
      probe.current = requestAnimationFrame(() => {
        probe.current = 0;
        if (!chokes(choke.current, performance.now() - now)) return;
        choke.current = createChoke(); // measured afresh once something was done about it
        onChoke();
      });
    }
    const signals = { pointer, press, th, layout, greet };
    if (rests(signals, now) || !(isBusy(signals, now) || tucking(layout.current) || resizing(layout.current, now))) return;
    lastBusyFrame.current = now;
    invalidate(); // the next frame, from inside this one
  });

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const watch = (now: number) => {
      raf = requestAnimationFrame(watch);
      if (now - lastBusyFrame.current < ALIVE) return; // the frames drive themselves
      const signals = { pointer, press, th, layout, greet };
      if (rests(signals, now)) return;
      if (isBusy(signals, now) || tucking(layout.current) || resizing(layout.current, now) || now - last >= (layout.current.phone && !still ? PHONE_IDLE : idleGap(still))) {
        last = now;
        invalidate();
      }
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, still, pointer, press, th, layout, greet]);
  return null;
}
