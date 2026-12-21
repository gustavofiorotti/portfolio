/**
 * The room light catching (useDarkRoom.ts): the lamp's bulb flickers once, like a bulb taking (lit,
 * out, lit again), with only a small faint halo around it, and then the whole room lights up at once,
 * evenly: a short flat fade of the dark, never spreading from a point. Without the lamp in the
 * picture there is nothing to flicker: the room just lights up. Reduced motion: lit at once.
 */

/** The flicker on the bulb, before the room lights up (ms). */
export const FLICKER_MS = 140;
/** The flat fade of the dark, the whole room at once (ms). */
export const FADE_MS = 200;
/** The bulb is lit 0–45 ms, out 45–90 ms, lit again from 90 ms. */
const flickerOn = (ms: number) => ms < 45 || ms >= 90;
const easeOut = (p: number) => 1 - (1 - p) ** 3;

/** Where the light stands `ms` after the switch: the dark over the room (1 … 0) and the bulb's glow (0 … 1). */
export function catchAt(ms: number, flicker: boolean): { dark: number; bulb: number; done: boolean } {
  const wait = flicker ? FLICKER_MS : 0;
  if (ms < wait) return { dark: 1, bulb: flickerOn(ms) ? 1 : 0.12, done: false };
  const p = Math.min(1, Math.max(0, (ms - wait) / FADE_MS));
  // the bulb's own glow gives way to the lit room
  return { dark: 1 - easeOut(p), bulb: flicker ? 1 - p : 0, done: p >= 1 };
}

/** The bulb catching (`glow` 0 … 1): bright on the shade, a small faint halo around it, nothing further. */
export function drawBulb(ctx: CanvasRenderingContext2D, lamp: { x: number; y: number; r: number }, glow: number, rgb: string) {
  const R = lamp.r * 1.5;
  const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, R);
  g.addColorStop(0, `rgb(${rgb} / ${0.95 * glow})`);
  g.addColorStop(0.3, `rgb(${rgb} / ${0.7 * glow})`);
  g.addColorStop(0.62, `rgb(${rgb} / ${0.14 * glow})`);
  g.addColorStop(1, `rgb(${rgb} / 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(lamp.x - R, lamp.y - R, R * 2, R * 2);
}
