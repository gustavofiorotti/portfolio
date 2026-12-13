import { describe, expect, it } from "vitest";
import { createThrowTalk, HELD_EVERY, throwTalk } from "./throw-talk";

describe("throwTalk", () => {
  it("complains when the drag starts and again every few seconds while held", () => {
    const k = createThrowTalk();
    expect(throwTalk(k, "pending", 1)).toBeNull();
    expect(throwTalk(k, "held", 1.1)).toBe("held");
    expect(throwTalk(k, "held", 1.1 + HELD_EVERY - 0.1)).toBeNull();
    expect(throwTalk(k, "held", 1.1 + HELD_EVERY)).toBe("held");
  });

  it("is thrown when let go with speed, and the held bubble goes otherwise", () => {
    const k = createThrowTalk();
    throwTalk(k, "held", 0);
    expect(throwTalk(k, "flying", 0.5)).toBe("thrown");
    const still = createThrowTalk();
    throwTalk(still, "held", 0);
    expect(throwTalk(still, "home", 0.5)).toBe("letGo");
  });

  it("says he is dizzy once, when he lands", () => {
    const k = createThrowTalk();
    throwTalk(k, "flying", 0);
    expect(throwTalk(k, "dizzy", 1)).toBe("landed");
    expect(throwTalk(k, "dizzy", 1.1)).toBeNull();
    expect(throwTalk(k, "running", 2)).toBeNull();
  });

  it("starts a new run of complaints on the next drag", () => {
    const k = createThrowTalk();
    throwTalk(k, "held", 0);
    throwTalk(k, "flying", 0.2);
    expect(throwTalk(k, "held", 0.4)).toBe("held");
  });
});
