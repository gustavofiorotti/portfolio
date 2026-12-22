import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HAPPY_MS, HOP_MS, OPEN_MS, SHUT_MS, celebrate, changingFace, faceAt, hopAt, watchHappy } from "./gufi-happy";

describe("watchHappy", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("cheers up on a copy and calms down after HAPPY_MS", () => {
    const seen: boolean[] = [];
    const stop = watchHappy(() => true, (h) => seen.push(h));
    celebrate();
    expect(seen).toEqual([true]);
    vi.advanceTimersByTime(HAPPY_MS - 1);
    expect(seen).toEqual([true]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual([true, false]);
    stop();
  });

  it("copying again only keeps him happy for longer", () => {
    const seen: boolean[] = [];
    const stop = watchHappy(() => true, (h) => seen.push(h));
    celebrate();
    vi.advanceTimersByTime(1500);
    celebrate();
    vi.advanceTimersByTime(1500);
    expect(seen).toEqual([true]);
    vi.advanceTimersByTime(HAPPY_MS);
    expect(seen).toEqual([true, false]);
    stop();
  });

  it("does nothing while he is off screen, or after the cleanup", () => {
    const onChange = vi.fn();
    const stop = watchHappy(() => false, onChange);
    celebrate();
    stop();
    const stop2 = watchHappy(() => true, onChange);
    stop2();
    celebrate();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("faceAt", () => {
  it("closes the old eyes, swaps while shut and opens the new ones", () => {
    expect(faceAt(true, 0)).toEqual({ open: 1, smile: false });
    expect(faceAt(true, SHUT_MS - 0.01).open).toBeCloseTo(0.07, 2);
    expect(faceAt(true, SHUT_MS).open).toBeCloseTo(0.07, 5);
    expect(faceAt(true, SHUT_MS).smile).toBe(true);
    expect(faceAt(true, SHUT_MS + OPEN_MS)).toEqual({ open: 1, smile: true });
    expect(faceAt(false, 0).smile).toBe(true);
    expect(faceAt(false, Infinity)).toEqual({ open: 1, smile: false });
    expect(changingFace(100)).toBe(true);
    expect(changingFace(Infinity)).toBe(false);
  });
});

describe("hopAt", () => {
  it("leaves the ground twice, the second time lower, and rests before and after", () => {
    const rest = { y: 0, width: 1, height: 1 };
    expect(hopAt(0)).toEqual(rest);
    expect(hopAt(HOP_MS)).toEqual(rest);
    expect(hopAt(Infinity)).toEqual(rest);
    const ys = Array.from({ length: 96 }, (_, i) => hopAt(i * 10).y);
    const peaks = ys.filter((y, i) => i > 0 && i < 95 && y > 0.01 && y > ys[i - 1] && y >= ys[i + 1]);
    expect(peaks).toHaveLength(2);
    expect(peaks[0]).toBeGreaterThan(peaks[1]);
  });

  it("the still Gufi's CSS plays the same times", () => {
    const css = readFileSync("src/components/sections/gufi-still.css", "utf8");
    expect(css).toContain(`gufi-hop ${HOP_MS}ms`);
    expect(css).toContain(`gufi-shut ${SHUT_MS}ms`);
    expect(css).toContain(`gufi-open ${OPEN_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1) ${SHUT_MS}ms`);
  });
});
