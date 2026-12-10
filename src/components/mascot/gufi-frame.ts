// Framing and behaviour of the footer's 3D Gufi, kept out of the component so it can be tested.

/** The ball with its fur, in scene units (Strands radius 0.92 plus ~0.2 of fur). */
export const BALL_R = 1.12;
/** The stage is this much wider than the ball, so the fur on the sides is never cut. */
export const STAGE_OVER_BALL = 1.1;

/**
 * Camera for a stage w × h px that shows the top of the ball: as wide as the stage allows
 * (STAGE_OVER_BALL), the stage's top edge where a 2:1 stage showing his upper half would put it.
 * A 2:1 stage ends on the equator; a shorter one cuts him higher (the footer cuts him a little under
 * his eyes). Returns the vertical field of view (degrees) and the height the camera looks at, for a
 * camera `dist` units away.
 */
export function frameUpperHalf(w: number, h: number, dist: number): { fov: number; y: number } {
  const unitsPerPx = (2 * BALL_R) / (w / STAGE_OVER_BALL);
  const visible = h * unitsPerPx;
  const top = (w / 2) * unitsPerPx;
  return { fov: (2 * Math.atan(visible / 2 / dist) * 180) / Math.PI, y: top - visible / 2 };
}

/** Turn around the vertical axis for a scroll progress 0..1: his back, then his face at the end. */
export function turnAt(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return -Math.PI * (1 - p);
}

/**
 * Strands for this GPU: the frames he replaces had 420k, far too many live. A desktop GPU (Apple
 * silicon, discrete cards) gets 120k, an integrated or unknown one 50k, and a touch screen (iPad,
 * wide phones in 3D) 40k at most: a tablet GPU at 2x is not a laptop's. adaptStrands moves it from
 * there.
 */
export function strandsFor(renderer: string, touch = false): number {
  const r = renderer.toLowerCase();
  const base = /apple m\d|apple gpu|nvidia|geforce|radeon(?! (vega|graphics))|rtx|arc a/.test(r) ? 120000 : 50000;
  return touch ? Math.min(base, 40000) : base;
}

export const MIN_STRANDS = 20000;

/** Frames left out each time he comes on screen (or gets a new coat): scroll, compile, upload. */
export const SETTLE_FRAMES = 60;
const WINDOW = 90;

/** Frame-rate bookkeeping for paceFrame. `up` is a better count waiting for him to leave the screen. */
export type Pace = { frames: number; time: number; slow: number; good: number; settle: number; up: number | null };
export const newPace = (): Pace => ({ frames: 0, time: 0, slow: 0, good: 0, settle: SETTLE_FRAMES, up: null });

/**
 * Quality that follows the frame rate, without visible stages: the frames right after he comes on
 * screen are left out (they carry the scroll and the page still loading, and once read as slow,
 * thinning his coat to 30k and growing it back in steps). Over windows of 90 frames, two slow ones
 * in a row (under 40 fps) halve the strands at once, down to MIN_STRANDS; three smooth ones (over
 * 55 fps) earn a doubling, up to the GPU's base, that waits in `up` until he is off screen, so
 * his fur never grows in front of you. Returns the count to draw now.
 */
export function paceFrame(p: Pace, delta: number, count: number, base: number): number {
  if (delta >= 0.25) {
    p.settle = SETTLE_FRAMES; // a long gap: he is just coming back on screen
    return count;
  }
  if (p.settle > 0) {
    p.settle -= 1;
    return count;
  }
  p.frames += 1;
  p.time += delta;
  if (p.frames < WINDOW) return count;
  const avg = p.time / p.frames;
  p.frames = 0;
  p.time = 0;
  if (avg > 1 / 40) {
    p.good = 0;
    p.up = null;
    p.slow += 1;
    if (p.slow < 2) return count;
    p.slow = 0;
    p.settle = SETTLE_FRAMES; // the thinner coat is built and uploaded: not measured
    return Math.max(MIN_STRANDS, Math.round(count / 2));
  }
  p.slow = 0;
  if (avg >= 1 / 55 || count >= base) {
    p.good = 0;
    return count;
  }
  p.good += 1;
  if (p.good >= 3) {
    p.good = 0;
    p.up = Math.min(base, count * 2);
  }
  return count;
}

/** Eye openness for a blink that started at `at` (s), 0.16 s long; 1 when not blinking. */
export function blinkOpen(t: number, at: number): number {
  const u = (t - at) / 0.16;
  if (u < 0 || u > 1) return 1;
  return 1 - 0.93 * Math.sin(u * Math.PI);
}

/**
 * Calls `done` once `canvas` (Bobby's .mascot-canvas) has finished fading in (is-shown, opacity 1),
 * checking every frame; right away without a canvas. Returns a cancel function.
 */
export function whenShown(canvas: Element | null, done: () => void): () => void {
  let raf = 0;
  const check = () => {
    if (!canvas || (canvas.classList.contains("is-shown") && getComputedStyle(canvas).opacity === "1")) done();
    else raf = requestAnimationFrame(check);
  };
  raf = requestAnimationFrame(check);
  return () => cancelAnimationFrame(raf);
}
