// The footer Gufi celebrating when the visitor copies the e-mail (Gustavo, 22/12): his eyes close
// like a blink, open as ^^, and he hops twice. The live Gufi (FooterGufi) plays it from the
// functions here; the still one (gufi-still.css) plays the same poses and times in CSS.

import { play } from "@/lib/sound";

const EVENT = "gufi-happy";

/** How long he stays happy, and how long the notice above him stays (ms). */
export const HAPPY_MS = 2400;
/** The eyes close, swap shape while shut, and open again (ms). */
export const SHUT_MS = 90;
export const OPEN_MS = 160;
/** The two hops together (ms). */
export const HOP_MS = 950;
/** Openness of the eyes while shut. */
const SHUT = 0.07;

/** Tells whichever Gufi is on screen that the e-mail was copied. */
export function celebrate() {
  // with reduced motion he does not hop, so only the notes play
  play("happy", window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 1);
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Calls `onChange(true)` when he should cheer up and `onChange(false)` HAPPY_MS later. Copying
 * again meanwhile only keeps him happy for longer. `ready` says whether he is on screen to be seen.
 * Returns the cleanup.
 */
export function watchHappy(ready: () => boolean, onChange: (happy: boolean) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onHappy = () => {
    if (!ready()) return;
    if (timer === undefined) onChange(true);
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      onChange(false);
    }, HAPPY_MS);
  };
  window.addEventListener(EVENT, onHappy);
  return () => {
    window.removeEventListener(EVENT, onHappy);
    clearTimeout(timer);
  };
}

/** The eyes `ms` after his mood changed to `happy`: how open, and whether they are ^^ by now. */
export function faceAt(happy: boolean, ms: number): { open: number; smile: boolean } {
  if (ms < SHUT_MS) return { open: 1 - (1 - SHUT) * (ms / SHUT_MS) ** 2, smile: !happy };
  const u = Math.min(1, (ms - SHUT_MS) / OPEN_MS);
  return { open: 1 - (1 - SHUT) * (1 - u) ** 3, smile: happy };
}

/** He is changing expression: the blink waits. */
export const changingFace = (ms: number) => ms < SHUT_MS + OPEN_MS;

/** Height of the 2:1 box that shows his upper half, in scene units (the hop is in % of it). */
const BOX = 1.232;
/** He squashes about a point this far below his centre, like the still's transform-origin. */
const FOOT = -0.6 * BOX;

// time (0..1 of HOP_MS), lift (of BOX), width, height; the same poses as gufi-hop in gufi-still.css
const HOPS = [
  [0, 0, 1, 1],
  [0.12, 0, 1.02, 0.97],
  [0.32, 0.045, 0.99, 1.02],
  [0.54, 0, 1.015, 0.98],
  [0.74, 0.025, 1, 1],
  [1, 0, 1, 1],
] as const;

export type Hop = { y: number; width: number; height: number };

/** The two hops `ms` after he cheered up: how far to move his body (scene units) and its scale. */
export function hopAt(ms: number): Hop {
  const u = ms / HOP_MS;
  if (!(u > 0 && u < 1)) return { y: 0, width: 1, height: 1 };
  const i = HOPS.findIndex(([at]) => at > u);
  const a = HOPS[i - 1];
  const b = HOPS[i];
  const p = (u - a[0]) / (b[0] - a[0]);
  const k = (1 - Math.cos(Math.PI * p)) / 2;
  const mix = (n: 1 | 2 | 3) => a[n] + (b[n] - a[n]) * k;
  const height = mix(3);
  return { y: mix(1) * BOX + FOOT * (1 - height), width: mix(2), height };
}
