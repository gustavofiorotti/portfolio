import { describe, expect, it } from "vitest";
import { count, createMeter, fps, report } from "./meter";

describe("the frame meter", () => {
  it("turns gaps between frames into fps, and skips a hidden tab", () => {
    const m = createMeter();
    for (let i = 0; i < 60; i++) count(m.page.rolando, 1000 / 60);
    count(m.page.rolando, 60_000);
    expect(fps(m.page.rolando)).toBe(60);
    count(m.page.rolando, 80);
    expect(m.page.rolando).toMatchObject({ worst: 80, late: 1 });
    expect(fps(m.bobby.rolando)).toBeNull();
    expect(report(m)).toMatch(/rolando +5\d/);
  });
});
