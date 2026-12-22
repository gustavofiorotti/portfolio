import { describe, expect, it } from "vitest";
import { CATCH_MS, FADE_MS, REST_MS, catchAt } from "./light-catch";

const run = (lamp = true) => Array.from({ length: (CATCH_MS + FADE_MS) / 10 + 1 }, (_, i) => ({ ms: i * 10, ...catchAt(i * 10, lamp) }));

describe("the room light catching", () => {
  it("bulb alone, a flicker, out, bulb again, and only then the room", () => {
    const bulb = (ms: number) => catchAt(ms, true).bulb;
    expect(bulb(0)).toBe(0);
    expect(bulb(120)).toBe(1);
    expect(bulb(215)).toBeCloseTo(0.3);
    expect(bulb(300)).toBe(1);
    expect(bulb(450)).toBe(0);
    expect(bulb(700)).toBe(1);
    expect(CATCH_MS + FADE_MS).toBeLessThanOrEqual(1000);
    for (const { ms, dark } of run()) if (ms < CATCH_MS) expect(dark).toBe(1);
  });

  it("then lights the whole room in a short flat fade", () => {
    const mid = catchAt(CATCH_MS + FADE_MS / 2, true);
    expect(mid.dark).toBeGreaterThan(0);
    expect(mid.dark).toBeLessThan(0.5);
    expect(catchAt(CATCH_MS + FADE_MS, true)).toEqual({ dark: 0, bulb: 0, done: true });
    let last = 1;
    for (const { dark } of run()) {
      expect(dark).toBeLessThanOrEqual(last);
      last = dark;
    }
  });

  it("never flashes more than three times in any second", () => {
    // a flash starts each time the bulb goes from dimmed to bright
    const starts: number[] = [];
    let low = true;
    for (const { ms, bulb, dark } of run()) {
      const light = Math.max(bulb, 1 - dark);
      if (low && light > 0.9) starts.push(ms);
      if (light > 0.9) low = false;
      if (light < 0.5) low = true;
    }
    expect(starts).toHaveLength(3);
    for (const s of starts) expect(starts.filter((x) => x >= s && x < s + 1000).length).toBeLessThanOrEqual(3);
  });

  it("nor does the bulb when it is switched off and on again as soon as it may catch once more", () => {
    // the first catch cut off at any moment, or run in full, and the next REST_MS after it began
    for (let cut = 50; cut <= REST_MS; cut += 50) {
      const starts: number[] = [];
      let low = true;
      for (let ms = 0; ms < REST_MS + CATCH_MS; ms += 10) {
        const bulb = ms < cut ? catchAt(ms, true).bulb : ms < REST_MS ? 0 : catchAt(ms - REST_MS, true).bulb;
        if (low && bulb > 0.9) starts.push(ms);
        if (bulb > 0.9) low = false;
        if (bulb < 0.5) low = true;
      }
      for (const s of starts) expect(starts.filter((x) => x >= s && x < s + 1000).length).toBeLessThanOrEqual(3);
    }
  });

  it("without the lamp in the picture there is nothing to catch: the room lights up at once", () => {
    expect(catchAt(0, false)).toMatchObject({ dark: 1, bulb: 0 });
    expect(catchAt(FADE_MS, false)).toEqual({ dark: 0, bulb: 0, done: true });
  });
});
