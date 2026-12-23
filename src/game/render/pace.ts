/**
 * Keeps the frame rate by giving up sharpness: when frames stay slow for a while, the canvas is drawn
 * with fewer pixels. It never goes back up, so the image does not pulse between two sizes.
 */
export type Pace = { scale: number; slow: number; seen: number };

const WINDOW = 45; // frames looked at together
const SLOW = 1 / 52; // seconds: anything longer than this misses 60 fps
const STEP = 0.85;
export const MIN_SCALE = 0.52;

export const newPace = (): Pace => ({ scale: 1, slow: 0, seen: -30 }); // the first frames compile shaders

/** Feeds one frame; true when the scale just changed. */
export function pace(p: Pace, dt: number): boolean {
  if (dt <= 0 || dt > 0.12) return false; // a hidden tab or a hiccup, not the drawing
  p.seen++;
  if (p.seen <= 0) return false;
  if (dt > SLOW) p.slow++;
  if (p.seen < WINDOW) return false;
  const lagging = p.slow > WINDOW * 0.4;
  p.seen = p.slow = 0;
  if (!lagging || p.scale <= MIN_SCALE) return false;
  p.scale = Math.max(MIN_SCALE, p.scale * STEP);
  return true;
}
