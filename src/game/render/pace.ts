/**
 * Keeps the frame rate by giving up sharpness: when frames stay slow for a while, the canvas is drawn
 * with fewer pixels. It does not go back up, so the image does not pulse between two sizes, but for one
 * case: at the floor the frames are as slow as at the start. Then pixels were never what held them (a
 * phone in low power mode draws at 30 fps whatever is on the screen), and the sharpness is given back
 * for good.
 */
export type Pace = {
  scale: number;
  slow: number;
  seen: number;
  /** Seconds of the frames in this window. */
  spent: number;
  /** Mean frame of the window that asked for the first cut. */
  before: number;
  /** Fewer pixels did not help: nothing else is tried. */
  settled: boolean;
};

const WINDOW = 45; // frames looked at together
const SLOW = 1 / 52; // seconds: anything longer than this misses 60 fps
const STEP = 0.85;
export const MIN_SCALE = 0.52;
const HELPED = 0.88; // a floor window longer than this share of the first one gained nothing

export const newPace = (): Pace => ({ scale: 1, slow: 0, seen: -30, spent: 0, before: 0, settled: false }); // the first frames compile shaders

/** Feeds one frame; true when the scale just changed. */
export function pace(p: Pace, dt: number): boolean {
  if (p.settled || dt <= 0 || dt > 0.12) return false; // a hidden tab or a hiccup, not the drawing
  p.seen++;
  if (p.seen <= 0) return false;
  p.spent += dt;
  if (dt > SLOW) p.slow++;
  if (p.seen < WINDOW) return false;
  const lagging = p.slow > WINDOW * 0.4;
  const mean = p.spent / WINDOW;
  p.seen = p.slow = p.spent = 0;
  if (!lagging) return false;
  if (p.scale <= MIN_SCALE) {
    p.settled = true;
    if (mean < p.before * HELPED) return false;
    p.scale = 1;
    return true;
  }
  if (p.scale === 1) p.before = mean;
  p.scale = Math.max(MIN_SCALE, p.scale * STEP);
  return true;
}
