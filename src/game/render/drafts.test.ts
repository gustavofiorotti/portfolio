import { describe, expect, it } from "vitest";
import { act } from "./drafts";

const at = { x: 100, y: 0 };

describe("the drafts", () => {
  it("those who run away end up out of sight", () => {
    for (const kind of ["draft-flee", "draft-cross", "draft-run"] as const) {
      expect(act(kind, at, 0, 0.4, null, 95).seen).toBe(true);
      expect(act(kind, at, 0, 8, null, 95).seen).toBe(false);
    }
  });

  it("the one who peeks ducks when he comes near", () => {
    expect(act("draft-peek", at, 0, 3, null, 94).seen).toBe(true);
    expect(act("draft-peek", at, 0, 4, 0.5, 98).seen).toBe(false);
  });

  it("the one who helps is on the plate before the door opens, and stays until he is through", () => {
    const waiting = act("draft-help", at, 0, 1, null, 97);
    expect(waiting.z).toBeCloseTo(-3.3);
    const later = act("draft-help", at, 0, 30, null, 97);
    expect(later.seen).toBe(true);
    expect(later.y).toBeCloseTo(0);
    expect(act("draft-help", at, 0, 32, 2, 101).seen).toBe(false);
  });
});
