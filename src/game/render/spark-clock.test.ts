import { describe, expect, it } from "vitest";
import { sparksAt } from "./spark-clock";

describe("the cable's sparks", () => {
  it("spit now and then, silent most of the time, and never in step", () => {
    const times = Array.from({ length: 3000 }, (_, i) => i / 60);
    const on = times.filter((t) => sparksAt(0, t)).length / times.length;
    expect(on).toBeGreaterThan(0.04);
    expect(on).toBeLessThan(0.3);
    expect(times.some((t) => sparksAt(0, t) !== sparksAt(1, t))).toBe(true);
  });
});
