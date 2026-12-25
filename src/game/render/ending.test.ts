import { describe, expect, it } from "vitest";
import { lightReturns } from "./ending";

describe("the light going back", () => {
  it("leaves Bobby, only ever moves towards the switch, and gets there", () => {
    expect(lightReturns(0, 8, 938).front).toBe(938);
    expect(lightReturns(1, 8, 938).front).toBeCloseTo(8);
    let last = 938;
    for (let e = 0; e <= 1; e += 0.002) {
      const { front } = lightReturns(e, 8, 938);
      expect(front).toBeLessThanOrEqual(last + 1e-6);
      // no jump: over 14 s this is under 130 m/s, with the view pulled back
      expect(last - front).toBeLessThan(3.8);
      last = front;
    }
  });
});
