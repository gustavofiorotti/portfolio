import { afterEach, describe, expect, it, vi } from "vitest";
import { BALL_R, STAGE_OVER_BALL, MIN_STRANDS, SETTLE_FRAMES, blinkOpen, frameUpperHalf, newPace, paceFrame, strandsFor, turnAt, whenShown, type Pace } from "./gufi-frame";
import { clip } from "./overlays";

describe("footer Gufi framing", () => {
  it("shows the upper half: equator on the bottom edge, ball 1/1.1 of the width", () => {
    const w = 902, h = 451, dist = 9;
    const { fov, y } = frameUpperHalf(w, h, dist);
    const visible = 2 * dist * Math.tan(((fov / 2) * Math.PI) / 180);
    expect(y).toBeCloseTo(visible / 2); // the camera centre is half the view up: equator at the bottom
    const ballPx = ((2 * BALL_R) / visible) * h;
    expect(ballPx).toBeCloseTo(w / STAGE_OVER_BALL);
  });
  it("a shorter stage keeps the same top and ball size, cutting him higher", () => {
    const w = 836, dist = 9;
    const half = frameUpperHalf(w, w / 2, dist);
    const cut = frameUpperHalf(w, 324, dist);
    const view = (f: { fov: number }) => 2 * dist * Math.tan(((f.fov / 2) * Math.PI) / 180);
    expect(cut.y + view(cut) / 2).toBeCloseTo(half.y + view(half) / 2); // same top edge
    expect(view(cut) / 324).toBeCloseTo(view(half) / (w / 2)); // same units per px: same ball
  });
  it("turns from his back to his face with the scroll, clamped", () => {
    expect(turnAt(0)).toBeCloseTo(-Math.PI);
    expect(turnAt(1)).toBe(-0);
    expect(turnAt(2)).toBe(turnAt(1));
    expect(turnAt(-1)).toBe(turnAt(0));
  });
  it("gives fewer strands to integrated or unknown GPUs", () => {
    expect(strandsFor("ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)")).toBe(120000);
    expect(strandsFor("ANGLE (NVIDIA GeForce RTX 3060)")).toBe(120000);
    expect(strandsFor("ANGLE (Intel, Intel(R) UHD Graphics 620)")).toBe(50000);
    expect(strandsFor("")).toBe(50000);
  });
  it("caps touch screens (iPad, wide phones) at 40k", () => {
    expect(strandsFor("Apple GPU", true)).toBe(40000);
    expect(strandsFor("", true)).toBe(40000);
  });
  // feeds `frames` frames of `dt` seconds; returns the last count drawn
  const run = (p: Pace, frames: number, dt: number, count: number, base = 120000) => {
    for (let i = 0; i < frames; i++) count = paceFrame(p, dt, count, base);
    return count;
  };

  it("leaves out the frames right after he comes on screen", () => {
    const p = newPace();
    expect(run(p, SETTLE_FRAMES, 1 / 10, 120000)).toBe(120000); // a terrible start, not measured
    expect(p.frames).toBe(0);
    expect(run(p, 180, 1 / 60, 120000)).toBe(120000);
    paceFrame(p, 2, 120000, 120000); // a long gap: back on screen, settling again
    expect(p.settle).toBe(SETTLE_FRAMES);
  });

  it("halves only after two slow windows in a row, then lets the new coat settle", () => {
    const p = newPace();
    let c = run(p, SETTLE_FRAMES + 90, 1 / 30, 120000);
    expect(c).toBe(120000); // one slow window is not enough
    c = run(p, 90, 1 / 30, c);
    expect(c).toBe(60000);
    expect(p.settle).toBe(SETTLE_FRAMES);
    expect(run(p, SETTLE_FRAMES + 180, 1 / 20, 25000)).toBe(MIN_STRANDS);
  });

  it("a fuller coat waits in `up` (applied off screen) and never passes the base", () => {
    const p = newPace();
    const c = run(p, SETTLE_FRAMES + 270, 1 / 60, 60000);
    expect(c).toBe(60000); // never grows on screen
    expect(p.up).toBe(120000);
    const q = newPace();
    run(q, SETTLE_FRAMES + 270, 1 / 60, 120000);
    expect(q.up).toBeNull();
  });

  it("blinks for 0.16 s and is open otherwise", () => {
    expect(blinkOpen(1, 2)).toBe(1);
    expect(blinkOpen(2.08, 2)).toBeCloseTo(0.07);
    expect(blinkOpen(2.3, 2)).toBe(1);
  });
});

describe("overlay scissor box", () => {
  it("clips to the canvas and flips y", () => {
    expect(clip({ left: 100, top: 600, right: 500, bottom: 1000 }, 1440, 900)).toEqual([100, 0, 400, 300]);
    expect(clip({ left: 0, top: 950, right: 10, bottom: 990 }, 1440, 900)).toBeNull();
  });
});

describe("hand-over from the still picture", () => {
  afterEach(() => vi.useRealTimers());

  it("waits for the canvas to be fully shown, and can be cancelled", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    const canvas = document.createElement("div");
    document.body.append(canvas);
    const done = vi.fn();
    whenShown(canvas, done);
    vi.advanceTimersByTime(100);
    expect(done).not.toHaveBeenCalled(); // still fading in
    canvas.classList.add("is-shown");
    vi.advanceTimersByTime(20);
    expect(done).toHaveBeenCalledOnce();

    const later = vi.fn();
    canvas.classList.remove("is-shown");
    const cancel = whenShown(canvas, later);
    cancel(); // the scene left (or reduced motion was toggled) before he showed up
    canvas.classList.add("is-shown");
    vi.advanceTimersByTime(100);
    expect(later).not.toHaveBeenCalled();
    canvas.remove();
  });

  it("without a canvas, hands over at once", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    const done = vi.fn();
    whenShown(null, done);
    vi.advanceTimersByTime(20);
    expect(done).toHaveBeenCalledOnce();
  });
});
