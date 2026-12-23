"use client";
import { useEffect, useRef, type MutableRefObject } from "react";
import { PHONE_PPU } from "./phone";
import { touchGrab } from "./touch-grab";
import type { Throw } from "./throw";
import { toOffset, type Layout } from "./ViewRig";

const SIZE = Math.round(PHONE_PPU * 2.6); // his fur and his free hand too: no edge of him scrolls the page

/**
 * Where a finger can touch Bobby on a phone: a round, invisible spot over his body (the canvas itself
 * never takes touches). It is inside his box, so it goes where he goes and he can be caught again.
 * The box says what the finger is doing (data-touch), for the signs in phone.css.
 */
export function BobbyPad({ th, layout, still }: { th: MutableRefObject<Throw>; layout: MutableRefObject<Layout>; still: boolean }) {
  const pad = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = pad.current;
    if (!el) return;
    const L = layout.current;
    const box = el.closest<HTMLElement>(".bobby-box");
    const touched = () => {
      L.touchedAt = performance.now(); // every display frame while a finger is on him
    };
    el.addEventListener("touchstart", touched, { passive: true });
    el.addEventListener("touchmove", touched, { passive: true });
    const stop = touchGrab(el, {
      canLift: !still,
      th: () => th.current,
      at: (x, y) => toOffset(L, x, y),
      over: (x, y) => {
        const r = el.getBoundingClientRect();
        return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < SIZE * 0.6;
      },
      onPhase: (phase) => {
        L.stroking = phase === "stroke";
        if (box) box.dataset.touch = phase;
        const html = document.documentElement;
        if (phase !== "lifted") return void delete html.dataset.bobbyDrag;
        html.dataset.bobbyDrag = "";
        touched();
        navigator.vibrate?.(12); // Android; the iPhone has no such thing on the web
      },
    });
    return () => {
      stop();
      el.removeEventListener("touchstart", touched);
      el.removeEventListener("touchmove", touched);
    };
  }, [th, layout, still]);

  return <div ref={pad} className="bobby-pad" style={{ width: SIZE, height: SIZE, margin: -SIZE / 2 }} />;
}
