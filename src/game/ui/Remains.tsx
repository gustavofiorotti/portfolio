"use client";
import type { CSSProperties, Ref } from "react";
import type { Spot } from "../core/types";
import { RUNS, SPARK_IN, SPITS } from "../render/prowl";
import type { LightSpot } from "./light-spot";

/** What Bobby left of the light, where it was. He goes and looks; `moveRemains` lights it. */
export function Remains({ at, ref }: { at: LightSpot; ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="game-remains" aria-hidden="true" style={{ left: at.x, top: at.y } as CSSProperties}>
      <i />
      <svg width="96" height="132" viewBox="-48 -60 96 132" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {at.glass ? (
          <>
            <path d="M-9 26h18v7h-18zM-7 33h14v6h-14z" fill="#6f6a62" />
            <path d="M-9 26-17 12-9 14-13-2-2 9 1-7 6 10 15 1 10 15 18 14 9 26z" fill="#c8c2b2" fillOpacity="0.35" stroke="#d8d2c2" strokeWidth="1.2" />
            <path d="M-3 25-4 14M3 25 4 13" stroke="#b9845a" strokeWidth="1.6" />
          </>
        ) : (
          <>
            <path d="M-20-31 13-33 21-24 20 22 9 32-19 30-22 8-17-4z" fill="#0c0d0e" stroke="#3b3a37" strokeWidth="1.5" />
            <path d="M-20-31 13-33 21-24 11-27-4-22-12-26-17-14-22 8-17-4z" fill="#b9b2a4" />
            <path d="M-19 30 9 32 20 22 8 25-6 21z" fill="#a39c8f" />
            <path d="M-6-22C-12-4 4 2-4 16" stroke="#8f3a2c" strokeWidth="3" />
            <path d="M5-24C12-8-4 4 5 13" stroke="#35506b" strokeWidth="3" />
            <path d="M-4 16-6 21M-4 16-2 21M5 13 3 18M5 13 8 17" stroke="#d59a62" strokeWidth="1.3" />
          </>
        )}
      </svg>
      <b />
      <u />
    </div>
  );
}

const fade = (from: number, lasts: number, s: number) => (s < from ? 0 : Math.max(0, 1 - (s - from) / lasts));

/** Lit by the bit of light that goes with him, and by its own sparks. `s`: seconds into the opening. */
export function moveRemains(el: HTMLElement | null, at: LightSpot | null, now: Spot, s: number) {
  if (!el || !at) return;
  const near = Math.max(0, 1 - Math.max(0, Math.hypot(now.x - at.x, now.y - at.y) - now.size) / (now.size * 3));
  // a spit is two or three flashes, never the same strength
  const spit = Math.max(...SPITS.flatMap((t) => [fade(t, 0.09, s), fade(t + 0.13, 0.07, s) * 0.55, fade(t + 0.24, 0.28, s) * 0.85]));
  const runs = Math.max(0, s - RUNS);
  el.style.setProperty("--lit", String(s < SPARK_IN ? Math.min(1, near * 0.6 + spit) : 0));
  el.style.setProperty("--spit", String(spit));
  el.style.setProperty("--drop", `${runs * runs * 900}px`);
  el.style.setProperty("--run", String(runs > 0 ? Math.min(1, runs * 8) : 0));
}
