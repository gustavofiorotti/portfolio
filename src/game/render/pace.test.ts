import { describe, expect, it } from "vitest";
import { MIN_SCALE, newPace, pace } from "./pace";

const run = (dt: number, frames: number) => {
  const p = newPace();
  for (let i = 0; i < frames; i++) pace(p, dt);
  return p.scale;
};

describe("frame pace", () => {
  it("keeps full sharpness at 60 and 120 fps", () => {
    expect(run(1 / 60, 600)).toBe(1);
    expect(run(1 / 120, 600)).toBe(1);
  });
  it("gives up pixels when frames stay slow, down to a floor", () => {
    expect(run(1 / 30, 80)).toBeLessThan(1);
    expect(run(1 / 20, 5000)).toBe(MIN_SCALE);
  });
  it("ignores pauses and the shader warm-up", () => {
    expect(run(2, 300)).toBe(1);
    expect(run(1 / 30, 29)).toBe(1);
  });
});
