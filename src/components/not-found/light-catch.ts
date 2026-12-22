/**
 * The room light catching (useDarkRoom.ts), like a tired bulb taking: the lamp's bulb comes on alone
 * and lights a little around itself, flickers, goes out, comes on again with its halo, and then the
 * whole room lights up at once, evenly, never spreading from a point (Gustavo, 22/12). Without the
 * lamp in the picture there is nothing to catch: the room just lights up. Reduced motion: lit at once,
 * no flicker. The bulb comes on three times in all, never more than three flashes in a second; switched
 * on again within REST_MS, the bulb is still warm and the room lights up without the flicker.
 */

/** The bulb's glow (0 … 1) at each moment (ms from the switch), straight lines between them. */
export const BULB_STEPS: ReadonlyArray<readonly [number, number]> = [
  // on, alone, with its halo
  [0, 0], [45, 1], [155, 1],
  // a flicker
  [178, 0.3], [200, 0.3], [222, 1], [285, 1],
  // out
  [315, 0], [440, 0],
  // and on again, held a moment before the room follows
  [495, 1], [690, 1],
];
/** The bulb on its own, before the room lights up (ms); with FADE_MS, the room is fully lit in under 0.9 s. */
export const CATCH_MS = BULB_STEPS[BULB_STEPS.length - 1][0];
/** The flat fade of the dark, the whole room at once (ms). */
export const FADE_MS = 180;
/** The bulb only catches again this long (ms) after the last time it was switched on. */
export const REST_MS = 1200;
const easeOut = (p: number) => 1 - (1 - p) ** 3;

function bulbAt(ms: number) {
  const i = BULB_STEPS.findIndex(([at]) => at > ms);
  if (i < 0) return 1;
  const [t0, a] = BULB_STEPS[i - 1] ?? BULB_STEPS[0];
  const [t1, b] = BULB_STEPS[i];
  return a + ((b - a) * (ms - t0)) / (t1 - t0);
}

/** Where the light stands `ms` after the switch: the dark over the room (1 … 0) and the bulb's glow (0 … 1). */
export function catchAt(ms: number, lamp: boolean): { dark: number; bulb: number; done: boolean } {
  const wait = lamp ? CATCH_MS : 0;
  if (ms < wait) return { dark: 1, bulb: bulbAt(Math.max(0, ms)), done: false };
  const p = Math.min(1, Math.max(0, (ms - wait) / FADE_MS));
  // the bulb's own glow gives way to the lit room
  return { dark: 1 - easeOut(p), bulb: lamp ? 1 - p : 0, done: p >= 1 };
}

type Lamp = { x: number; y: number; r: number };

/** How far around the lamp its bulb lights the room, in radii of its shade. */
const REACH = 4.4;

/** Opens the dark around the lamp, so what its bulb lights in the room shows (`dark`: the veil's own). */
export function openHalo(ctx: CanvasRenderingContext2D, { x, y, r }: Lamp, glow: number, dark: number) {
  const R = r * REACH;
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  const a = glow * dark;
  // easing out to nothing: the light has no edge
  for (const [at, k] of [[0, 0.95], [0.22, 0.8], [0.45, 0.42], [0.7, 0.14], [0.88, 0.03], [1, 0]]) g.addColorStop(at, `rgb(0 0 0 / ${k * a})`);
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = g;
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.globalCompositeOperation = "source-over";
}

/** The bulb itself (`glow` 0 … 1): bright on the shade, in a warm haze (`bulb`, `haze`: "r g b"). */
export function drawBulb(ctx: CanvasRenderingContext2D, { x, y, r }: Lamp, glow: number, { bulb, haze }: { bulb: string; haze: string }) {
  const paint = (R: number, rgb: string, stops: number[][]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    for (const [at, k] of stops) g.addColorStop(at, `rgb(${rgb} / ${k * glow})`);
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  };
  paint(r * REACH, haze, [[0, 0.2], [0.25, 0.13], [0.55, 0.045], [1, 0]]);
  paint(r, bulb, [[0, 0.9], [0.3, 0.55], [0.6, 0.18], [1, 0]]);
}
