"use client";
import type { CSSProperties, Ref } from "react";
import type { Spot } from "../core/types";
import { glints, RUNS } from "../render/prowl";
import type { LightSpot } from "./light-spot";

/** The light of what Bobby left of the lamp, where it was: the thing itself is in the canvas (render/broken-light.ts). */
export function Remains({ at, ref }: { at: LightSpot; ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="game-remains" aria-hidden="true" style={{ left: at.x, top: at.y } as CSSProperties}>
      <i />
      <b />
      <u />
    </div>
  );
}

/** The flashes of its sparks, and the one that runs down out of the page. `s`: seconds into the opening. */
export function moveRemains(el: HTMLElement | null, at: LightSpot | null, now: Spot, s: number) {
  if (!el || !at) return;
  const runs = Math.max(0, s - RUNS);
  el.style.setProperty("--spit", String(glints(at, now, s).spit));
  el.style.setProperty("--drop", `${runs * runs * 900}px`);
  el.style.setProperty("--run", String(runs > 0 ? Math.min(1, runs * 8) : 0));
}
