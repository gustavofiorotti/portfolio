import { expect, it } from "vitest";
import { BUILD_TIME, FIX_AT, FIX_FLIES, reunionOf } from "./reunion";

it("goes in order, however many tokens he brings, and is never cut short without them", () => {
  for (let n = 0; n <= 24; n++) {
    const r = reunionOf(n);
    expect(r.eat).toBeGreaterThanOrEqual(r.pour + Math.max(0, n - 1) * r.gap);
    expect(r.build).toBeGreaterThanOrEqual(4.8);
    expect(r.build).toBeGreaterThan(r.eaten);
    expect(r.relight).toBeGreaterThan(r.build + FIX_AT[3] + FIX_FLIES);
    expect(r.end).toBeGreaterThan(r.relight);
    expect(r.relight).toBeLessThan(15);
  }
  expect(reunionOf(0).eat).toBe(reunionOf(0).eaten);
  expect(BUILD_TIME).toBeGreaterThan(FIX_AT[3] + FIX_FLIES);
});
