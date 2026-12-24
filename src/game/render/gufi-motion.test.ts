import { describe, expect, it } from "vitest";
import type { GufiView } from "../core/types";
import { movePose, newPose, STRIDE } from "./gufi-motion";

const gufi = (over: Partial<GufiView> = {}): GufiView => ({
  x: 0, y: 0, vx: 0, vy: 0, facing: 1, grounded: true, landSpeed: 0, sinceLand: 9, pushing: false, mood: "calm", dead: false, fate: "fall", deadFor: 0, load: 0, ...over,
});
const DT = 1 / 60;

describe("Gufi's movement", () => {
  it("hops by the ground covered, not by the clock", () => {
    const slow = newPose();
    const fast = newPose();
    for (let i = 0; i < 120; i++) movePose(slow, gufi({ vx: 2 }), false, DT, false);
    for (let i = 0; i < 60; i++) movePose(fast, gufi({ vx: 4 }), false, DT, false);
    expect(slow.gait).toBeCloseTo(fast.gait, 3);
    expect(slow.gait).toBeCloseTo(4 / STRIDE, 3);
  });

  it("flattens more the harder he lands, and always recovers", () => {
    const lowest = (landSpeed: number) => {
      const p = newPose();
      movePose(p, gufi({ landSpeed }), true, DT, false);
      let low = p.tall.value;
      for (let i = 0; i < 120; i++) {
        movePose(p, gufi(), false, DT, false);
        low = Math.min(low, p.tall.value);
      }
      expect(p.tall.value).toBeCloseTo(1, 2);
      return low;
    };
    expect(lowest(12)).toBeLessThan(lowest(4));
    expect(lowest(12)).toBeGreaterThanOrEqual(0.55);
  });

  it("leans into the way he goes and never hops with reduced motion", () => {
    const p = newPose();
    for (let i = 0; i < 60; i++) movePose(p, gufi({ vx: 4 }), false, DT, true);
    expect(p.lean.value).toBeGreaterThan(0.05);
    expect(p.lift).toBeCloseTo(0, 5);
  });

  it("does not blow up after a long pause", () => {
    const p = newPose();
    movePose(p, gufi({ vx: 4, landSpeed: 14 }), true, 5, false);
    for (let i = 0; i < 200; i++) movePose(p, gufi(), false, DT, false);
    expect(p.tall.value).toBeCloseTo(1, 2);
    expect(p.lean.value).toBeCloseTo(0, 2);
  });
});
