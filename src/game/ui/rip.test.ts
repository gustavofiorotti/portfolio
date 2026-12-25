import { describe, expect, it } from "vitest";
import { BLOWS, bulbSmash, drawnBack, RIP } from "./rip";

describe("breaking the light", () => {
  it("his fist goes back before each blow and is on the switch at each one", () => {
    for (const blow of BLOWS) {
      expect(drawnBack(blow - 0.1)).toBeGreaterThan(0.95);
      expect(drawnBack(blow)).toBeCloseTo(0);
    }
  });
  it("the bulb comes down at the same seconds", () => {
    expect(bulbSmash(RIP - 0.1)[1]).toBeGreaterThan(1);
    expect(bulbSmash(RIP)[1]).toBeLessThan(0);
  });
});
