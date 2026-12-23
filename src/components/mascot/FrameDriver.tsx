"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import { ripSeconds } from "@/game/ui/rip";
import type { PressRequest } from "./press";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";
import { chokes, createChoke } from "./phone";
import { ZZZ_AFTER } from "./sleep";

type Pointer = { lastMove: number };
type Signals = { pointer: MutableRefObject<Pointer>; press: MutableRefObject<PressRequest>; th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; greet: MutableRefObject<number> };

/** Something is happening: a throw, a layout move, the pointer moved lately, a press, a greeting. */
export function isBusy({ pointer, press, th, layout, greet }: Signals, now: number): boolean {
  if (ripSeconds() >= 0) return true;
  const L = layout.current;
  // on a phone the pointer moves with every scroll: only a touch on him (or the bulb) counts
  const moved = L.phone ? (L.touchedAt ?? -Infinity) : pointer.current.lastMove;
  return th.current.mode !== "home" || L.moving || now - moved < 2500 || press.current.pending > 0 || now - press.current.at < 4000 || now < greet.current;
}

/** A frame drawn this recently (ms) means the busy chain is alive: frames are asking for the next. */
const ALIVE = 100;

const NAP_FRAMES = 8000; // ms he is seen asleep before the frames stop
const PHONE_IDLE = 1000 / 30;
const PHONE_SCROLL = 1000 / 20; // the page needs the time more; a slow float looks the same
const SCROLLING = 250; // ms since the page last moved

/** The page is on the move: its slow frames are its own, not his. */
export const scrolling = (L: Layout, now: number) => now - (L.scrolledAt ?? -Infinity) < SCROLLING;
/** ms between his frames on a phone while nothing happens to him. */
export const phoneGap = (L: Layout, now: number) => scrolling(L, now) ? PHONE_SCROLL : PHONE_IDLE;
const EARLY = 4; // ms: a screen frame that comes a hair early still counts, or 30 fps turns into 20

/**
 * On a phone the frames stop once he has been asleep for a while. Any touch, scroll or press of the bulb wakes him. He never stops because the page scrolls: he used to, and
 * looked frozen.
 */
export function rests({ pointer, press, th, layout, greet }: Signals, now: number): boolean {
  const L = layout.current;
  if (ripSeconds() >= 0) return false;
  if (!L.phone || th.current.mode !== "home" || press.current.pending > 0 || now - press.current.at < 4000) return false;
  if (now < greet.current) return false;
  return now - pointer.current.lastMove > ZZZ_AFTER * 1000 + NAP_FRAMES;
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
    // phones: how late the screen's next frame comes after each one of his, busy or idle. Not while
    // the page scrolls: a heavy page made him blurry, and then sent him away for the visit
    if (onChoke && !probe.current && !scrolling(layout.current, now)) {
      probe.current = requestAnimationFrame(() => {
        probe.current = 0;
        if (!chokes(choke.current, performance.now() - now)) return;
        choke.current = createChoke(); // measured afresh once something was done about it
        onChoke();
      });
    }
    const signals = { pointer, press, th, layout, greet };
    if (rests(signals, now) || !isBusy(signals, now)) return;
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
      if (isBusy(signals, now) || now - last >= (layout.current.phone && !still ? phoneGap(layout.current, now) - EARLY : idleGap(still))) {
        last = now;
        invalidate();
      }
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, still, pointer, press, th, layout, greet]);
  return null;
}
