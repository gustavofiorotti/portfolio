import { describe, expect, it } from "vitest";
import { angerAt, calmedDown, createFeel, endStroke, GRUDGE_S, levelOf, pettable, poke, stroke, STROKE_PX } from "./feelings";

describe("anger", () => {
  it("climbs one level after another with quick pokes", () => {
    const f = createFeel();
    const levels = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => poke(f, t));
    expect(levels).toEqual([1, 1, 2, 3, 4, 4]);
  });

  it("cools down after a pause", () => {
    const f = createFeel();
    for (let i = 0; i < 5; i++) poke(f, i * 0.1);
    expect(levelOf(angerAt(f, 0.5))).toBe(4);
    expect(levelOf(angerAt(f, 10))).toBe(0);
  });
});

describe("petting", () => {
  it("counts a stroke only after travelling far enough and turning around", () => {
    const f = createFeel();
    const go = (from: number, to: number, step: number) => {
      let counted = 0;
      for (let x = from; step > 0 ? x <= to : x >= to; x += step) if (stroke(f, x)) counted++;
      return counted;
    };
    expect(go(100, 100 + STROKE_PX + 6, 3)).toBe(0); // first sweep right
    expect(go(118, 90, -3)).toBe(1); // turns left: the right sweep counts
    expect(go(93, 140, 3)).toBe(1); // turns right again: the left sweep counts
  });

  it("counts up-and-down strokes too", () => {
    const f = createFeel();
    let counted = 0;
    for (let y = 100; y <= 130; y += 3) if (stroke(f, 200, y)) counted++;
    for (let y = 127; y >= 95; y -= 3) if (stroke(f, 200, y)) counted++;
    for (let y = 98; y <= 130; y += 3) if (stroke(f, 200, y)) counted++;
    expect(counted).toBe(2);
  });

  it("ignores tiny jitters", () => {
    const f = createFeel();
    let counted = 0;
    for (let i = 0; i < 20; i++) if (stroke(f, 100 + (i % 2) * 3)) counted++;
    expect(counted).toBe(0);
  });

  it("starts fresh after the pointer leaves", () => {
    const f = createFeel();
    stroke(f, 100);
    stroke(f, 130);
    endStroke(f);
    expect(stroke(f, 50)).toBe(false);
  });
});

describe("calm and the secret", () => {
  it("petting takes anger away right away", async () => {
    const { calm } = await import("./feelings");
    const f = createFeel();
    for (let i = 0; i < 5; i++) poke(f, i * 0.1);
    calm(f, 0.5);
    calm(f, 0.6);
    expect(levelOf(angerAt(f, 0.6))).toBeLessThan(4);
  });
});

describe("hit while being petted", () => {
  it("goes straight to angry, not just hurt", () => {
    const f = createFeel();
    expect(poke(f, 10)).toBe(1); // a plain first poke only hurts
    const g = createFeel();
    expect(poke(g, 10, true)).toBe(3);
  });

  it("refuses strokes for a moment, then takes them again", () => {
    const f = createFeel();
    poke(f, 10, true, 500); // scene clock 10 s, wall clock 500 s: the grudge follows the wall clock
    expect(pettable(f, 500.5)).toBe(false);
    expect(pettable(f, 500 + GRUDGE_S)).toBe(true);
    expect(pettable(createFeel(), 0)).toBe(true);
  });
});

describe("clicks in a row", () => {
  it("count up, and start over after a pause", async () => {
    const { nextEggCount, EGG_PAUSE_S } = await import("./feelings");
    expect(nextEggCount(0, -Infinity, 5)).toBe(1);
    expect(nextEggCount(3, 5, 5.4)).toBe(4);
    expect(nextEggCount(9, 5, 5 + EGG_PAUSE_S + 0.1)).toBe(1);
  });

  it("make him yelp, then ask for it to stop", async () => {
    const { pokeSay } = await import("./feelings");
    expect([1, 2, 3, 12, 20].map((n) => pokeSay(n, false))).toEqual(["poke", "poke", "angry", "angry", "angry"]);
    expect(pokeSay(1, true)).toBe("angry");
  });

  it("swells with each click and lets it go after a pause", async () => {
    const { rageAt } = await import("./feelings");
    expect(rageAt(3, 0)).toBe(0);
    expect(rageAt(12, 0)).toBeGreaterThan(rageAt(8, 0));
    expect(rageAt(20, 0)).toBe(1);
    expect(rageAt(20, 2)).toBe(0);
  });
});

describe("calmedDown", () => {
  // when he is over it, in seconds after the last of n quick clicks
  const over = (n: number) => {
    const f = createFeel();
    for (let i = 0; i < n; i++) poke(f, i * 0.2);
    const last = (n - 1) * 0.2;
    for (let s = 0; s < 20; s += 0.1) if (calmedDown(f, last + s, s)) return s;
    return Infinity;
  };

  it("waits for the clicks to stop, and for the cross face to go", () => {
    expect(over(1)).toBeGreaterThanOrEqual(1.5);
    expect(over(1)).toBeLessThan(1.8);
    expect(over(3)).toBeGreaterThan(2.5);
    expect(over(3)).toBeLessThan(3);
    const furious = createFeel();
    for (let i = 0; i < 12; i++) poke(furious, i * 0.2);
    expect(calmedDown(furious, 2.2 + 3, 3)).toBe(false);
    expect(over(12)).toBeLessThan(8);
  });
});
