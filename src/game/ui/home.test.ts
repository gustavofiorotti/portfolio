import { describe, expect, it } from "vitest";
import { CLOSE_S, FLY_S, HOLD_S, homeward, LIT_S } from "./home";

describe("the way back to the page", () => {
  it("closes, flies all the way and lights the page, in this order", () => {
    expect(homeward(0)).toEqual({ stage: "closing", left: 1, over: false });
    expect(homeward(CLOSE_S + 0.1).stage).toBe("closing");
    const middle = homeward(CLOSE_S + HOLD_S + FLY_S / 2);
    expect(middle.stage).toBe("flying");
    expect(middle.left).toBeCloseTo(0.5);
    expect(homeward(CLOSE_S + HOLD_S + FLY_S + 0.01)).toEqual({ stage: "lit", left: 0, over: false });
    expect(homeward(CLOSE_S + HOLD_S + FLY_S + LIT_S + 0.01).over).toBe(true);
  });
});
