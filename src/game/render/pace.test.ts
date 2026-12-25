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
  });
  it("stays at the floor when that is what makes it faster", () => {
    const p = newPace();
    for (let i = 0; i < 5000; i++) pace(p, 0.02 + 0.03 * p.scale * p.scale);
    expect(p.scale).toBe(MIN_SCALE);
  });
  it("gives the sharpness back, once, when fewer pixels changed nothing", () => {
    const p = newPace(); // low power mode: 30 fps whatever is drawn
    const sizes: number[] = [];
    for (let i = 0; i < 5000; i++) if (pace(p, 1 / 30)) sizes.push(p.scale);
    expect(sizes).toContain(MIN_SCALE);
    expect(sizes.at(-1)).toBe(1);
    expect(sizes.filter((s) => s === 1)).toHaveLength(1);
  });
  it("ignores pauses and the shader warm-up", () => {
    expect(run(2, 300)).toBe(1);
    expect(run(1 / 30, 29)).toBe(1);
  });
});
