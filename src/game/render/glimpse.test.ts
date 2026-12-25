import { describe, expect, it } from "vitest";
import { glimpseAt } from "./glimpse";

describe("Bobby from afar", () => {
  it("is already there, turned away, before Gufi comes", () => {
    expect(glimpseAt(-1, 3)).toMatchObject({ x: 0, scared: false, seen: true });
    expect(glimpseAt(-1, 3).yaw).toBeGreaterThan(1.8);
  });

  it("looks, jumps, and only then runs until he is out of sight", () => {
    expect(glimpseAt(0.7, 0)).toMatchObject({ x: 0, scared: true });
    expect(glimpseAt(0.7, 0).hop).toBeGreaterThan(0.3);
    let last = 0;
    for (let t = 1.3; t < 6; t += 0.1) {
      const { x } = glimpseAt(t, 0);
      expect(x).toBeGreaterThanOrEqual(last - 0.01);
      last = x;
    }
    expect(glimpseAt(6, 0).seen).toBe(false);
  });
});
