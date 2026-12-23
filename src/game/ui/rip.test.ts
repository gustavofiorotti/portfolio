import { describe, expect, it } from "vitest";
import { BLOWS, BREAK_S, bulbSmash, drawnBack, RIP, switchPose } from "./rip";

describe("breaking the light", () => {
  it("his fist goes back before each blow and is on the switch at each one", () => {
    for (const blow of BLOWS) {
      expect(drawnBack(blow - 0.1)).toBeGreaterThan(0.95);
      expect(drawnBack(blow)).toBeCloseTo(0);
    }
  });
  it("the switch takes two blows on the wall, and the third sends it off the page before the game takes over", () => {
    expect(switchPose(0.1)).toEqual({ x: 0, y: 0, turn: 0 });
    expect(switchPose(BLOWS[1] - 0.05).turn).toBeLessThan(switchPose(RIP - 0.05).turn);
    expect(switchPose(RIP - 0.05).y).toBe(0);
    expect(switchPose(BREAK_S).y).toBeGreaterThan(1000);
  });
  it("the bulb comes down at the same seconds", () => {
    expect(bulbSmash(RIP - 0.1)[1]).toBeGreaterThan(1);
    expect(bulbSmash(RIP)[1]).toBeLessThan(0);
  });
});
