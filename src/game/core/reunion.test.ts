import { expect, it } from "vitest";
import { BUILD_TIME, FIX_AT, FIX_FLIES, BITES, eatTime, mouthfuls, reunionOf, SAVOUR, toMouth } from "./reunion";

it("goes in order, however many tokens he brings, and is never cut short without them", () => {
  for (let n = 0; n <= 24; n++) {
    const r = reunionOf(n);
    expect(r.eat).toBeGreaterThanOrEqual(r.pour + Math.max(0, n - 1) * r.gap);
    expect(r.build).toBeGreaterThanOrEqual(4.8);
    expect(r.build).toBeGreaterThan(r.eaten + 3);
    expect(r.key).toBeGreaterThan(r.build + FIX_AT[3] + FIX_FLIES);
    expect(r.relight).toBeGreaterThan(r.key + 2);
    expect(r.end).toBeGreaterThan(r.relight);
    expect(r.relight).toBeLessThan(23);
  }
  expect(reunionOf(0).eat).toBe(reunionOf(0).eaten);
  expect(BUILD_TIME).toBeGreaterThan(FIX_AT[3] + FIX_FLIES);
});

it("eats every token he was given, one after another, and is done with the last before he swallows", () => {
  for (let n = 1; n <= 24; n++) {
    const all = mouthfuls(n);
    expect(all).toHaveLength(n);
    all.slice(1).forEach((m, i) => expect(m.at).toBeGreaterThan(all[i].at));
    expect(all[n - 1].at + toMouth(all[n - 1].held)).toBeLessThan(eatTime(n));
  }
  expect(toMouth(true) + BITES[2]).toBeLessThan(SAVOUR);
});
