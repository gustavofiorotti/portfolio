// @vitest-environment node
import { expect, it } from "vitest";
import { stutter } from "./sign";

it("stutters like an old tube, and then stays on for good", () => {
  const early = Array.from({ length: 40 }, (_, i) => stutter(i * 0.02));
  expect(Math.min(...early)).toBeLessThan(0.2);
  expect(Math.max(...early)).toBeGreaterThanOrEqual(1);
  for (let t = 0.76; t < 5; t += 0.1) expect(stutter(t)).toBe(1);
});
