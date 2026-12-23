"use client";
import { useEffect, useRef, type MutableRefObject } from "react";
import { PHONE_PPU } from "./phone";
import { touchGrab } from "./touch-grab";
import type { Throw } from "./throw";
import { toOffset, type Layout } from "./ViewRig";

const SIZE = Math.round(PHONE_PPU * 2.2);

/**
 * Where a finger can touch Bobby on a phone: a round, invisible spot over his body (the canvas itself
 * never takes touches). It is inside his box, so it goes where he goes and he can be caught again.
 */
export function BobbyPad({ th, layout, still }: { th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; still: boolean }) {
  const pad = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = pad.current;
    if (!el) return;
    const touched = () => {
      layout.current.touchedAt = performance.now(); // every display frame while a finger is on him
    };
    el.addEventListener("touchstart", touched, { passive: true });
    el.addEventListener("touchmove", touched, { passive: true });
    // less motion: taps and petting only, as on the desktop
    const stop = still
      ? () => {}
      : touchGrab(el, {
          th: () => th.current,
          at: (x, y) => toOffset(layout.current, x, y),
          over: (x, y) => {
            const r = el.getBoundingClientRect();
            return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < SIZE * 0.68;
          },
          onLift: () => {
            document.documentElement.dataset.bobbyDrag = "";
          },
          onDrop: () => delete document.documentElement.dataset.bobbyDrag,
        });
    return () => {
      stop();
      el.removeEventListener("touchstart", touched);
      el.removeEventListener("touchmove", touched);
    };
  }, [th, layout, still]);

  return <div ref={pad} className="bobby-pad" style={{ width: SIZE, height: SIZE, margin: -SIZE / 2 }} />;
}
