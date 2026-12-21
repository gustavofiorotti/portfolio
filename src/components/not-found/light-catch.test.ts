import { describe, expect, it } from "vitest";
import { FADE_MS, FLICKER_MS, catchAt } from "./light-catch";

describe("the room light catching", () => {
  it("flickers on the bulb first, with the room still dark: lit, out, lit", () => {
    expect(catchAt(0, true)).toMatchObject({ dark: 1, bulb: 1 });
    expect(catchAt(60, true)).toMatchObject({ dark: 1 });
    expect(catchAt(60, true).bulb).toBeLessThan(0.2);
    expect(catchAt(120, true)).toMatchObject({ dark: 1, bulb: 1 });
  });

  it("then lights the whole room in a short flat fade, all done in under half a second", () => {
    const mid = catchAt(FLICKER_MS + FADE_MS / 2, true);
    expect(mid.dark).toBeGreaterThan(0);
    expect(mid.dark).toBeLessThan(0.5);
    expect(catchAt(FLICKER_MS + FADE_MS, true)).toEqual({ dark: 0, bulb: 0, done: true });
    expect(FLICKER_MS + FADE_MS).toBeLessThan(500);
  });

  it("the dark only ever falls once the flicker is over", () => {
    let last = 1;
    for (let ms = 0; ms <= FLICKER_MS + FADE_MS; ms += 10) {
      const { dark } = catchAt(ms, true);
      expect(dark).toBeLessThanOrEqual(last);
      if (ms < FLICKER_MS) expect(dark).toBe(1);
      last = dark;
    }
  });

  it("without the lamp in the picture, no flicker: the room lights up at once", () => {
    expect(catchAt(0, false)).toMatchObject({ dark: 1, bulb: 0 });
    expect(catchAt(FADE_MS, false)).toEqual({ dark: 0, bulb: 0, done: true });
  });
});
