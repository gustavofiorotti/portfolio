import { describe, expect, it, vi } from "vitest";
import { createClock } from "./loop";

describe("createClock", () => {
  it.each([30, 60, 120, 144])("runs 60 steps per second at %i fps", (fps) => {
    const tick = vi.fn();
    const advance = createClock(tick);
    for (let i = 0; i < fps * 2; i++) advance(1 / fps);
    expect(Math.abs(tick.mock.calls.length - 120)).toBeLessThanOrEqual(1);
  });

  it("does not replay the time spent in another tab", () => {
    const tick = vi.fn();
    createClock(tick)(30);
    expect(tick.mock.calls.length).toBeLessThanOrEqual(6);
  });
});
