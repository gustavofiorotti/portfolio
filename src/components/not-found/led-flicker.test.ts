import { describe, expect, it } from "vitest";
import { blinkStarts, DARK_LEVEL, DIGITS, MIN_BLINK_GAP_MS, planBurst, type FlickerStep } from "./led-flicker";

/** Deterministic pseudo-random numbers, so a failure can be replayed. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("led flicker", () => {
  it("fails one digit at a time, any of the three", () => {
    const rand = seeded(7);
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const { digit } = planBurst(rand);
      expect(digit).toBeGreaterThanOrEqual(0);
      expect(digit).toBeLessThan(DIGITS);
      seen.add(digit);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it("never blinks more than 2.5 times per second, across many bursts in a row", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rand = seeded(seed);
      const steps: FlickerStep[] = [];
      for (let i = 0; i < 30; i++) steps.push(...planBurst(rand).steps);
      const starts = blinkStarts(steps);
      for (let i = 1; i < starts.length; i++) {
        expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(MIN_BLINK_GAP_MS);
      }
    }
  });

  it("ends every burst lit and holds before the next defect", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { steps } = planBurst(seeded(seed));
      const last = steps[steps.length - 1];
      expect(last.level).toBe(1);
      expect(last.ms).toBeGreaterThanOrEqual(1800);
    }
  });

  it("keeps a brownout above the dark level (dims, never blinks)", () => {
    // first draw below 0.3 picks the brownout
    const values = [0.5, 0.1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    let i = 0;
    const { steps } = planBurst(() => values[i++ % values.length]);
    expect(steps.slice(0, -1).every((s) => s.level >= DARK_LEVEL)).toBe(true);
    expect(blinkStarts(steps)).toEqual([]);
  });
});
