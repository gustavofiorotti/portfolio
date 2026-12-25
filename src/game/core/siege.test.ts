// @vitest-environment node
import { expect, it } from "vitest";
import { blowsAround, blowsBetween } from "./siege";
import { DARK_BLOWS, DARK_ROUND, STEP } from "./tuning";

it("goes on for as long as it is asked, and no blow is lost or heard twice between two frames", () => {
  let n = 0;
  for (let t = 0; t < DARK_ROUND * 20 - STEP; t += STEP) n += blowsBetween(t, t + STEP).length;
  expect(n).toBe(DARK_BLOWS.length * 20);
});

it("always knows the one before and the one after", () => {
  expect(blowsAround(0)).toEqual({ last: null, next: { at: DARK_BLOWS[0][0], force: DARK_BLOWS[0][1] } });
  for (let t = 0.1; t < DARK_ROUND * 3; t += 0.05) {
    const { last, next } = blowsAround(t);
    expect(last!.at).toBeLessThanOrEqual(t);
    expect(next.at).toBeGreaterThan(t);
    expect(next.at - last!.at).toBeLessThan(3);
  }
});
