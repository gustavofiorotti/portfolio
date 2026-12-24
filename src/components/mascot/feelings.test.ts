import { describe, expect, it } from "vitest";
import { angerAt, createFeel, endStroke, GRUDGE_S, levelOf, pettable, poke, stroke, STROKE_PX } from "./feelings";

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

  it("shows progress every few clicks until it is unlocked", async () => {
    const { eggProgress, EGG_GOAL } = await import("./feelings");
    expect(eggProgress(1)).toBeNull();
    expect(eggProgress(4)).toEqual({ filled: 1, total: 5, done: false });
    expect(eggProgress(7)).toEqual({ filled: 1, total: 5, done: false }); // still there between steps
    expect(eggProgress(16)).toEqual({ filled: 4, total: 5, done: false });
    expect(eggProgress(EGG_GOAL)).toEqual({ filled: 5, total: 5, done: true });
    expect(eggProgress(21)).toBeNull();
    expect(eggProgress(24)).toBeNull(); // the hatch shows only once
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

describe("secret only with clicks in a row", () => {
  it("counts quick clicks and starts over after a pause", async () => {
    const { nextEggCount, EGG_PAUSE_S } = await import("./feelings");
    expect(nextEggCount(0, -Infinity, 5)).toEqual({ n: 1, dropped: false });
    expect(nextEggCount(3, 5, 5.4)).toEqual({ n: 4, dropped: false });
    // a pause after the bar had shown: back to 1, and the bar comes back empty
    expect(nextEggCount(9, 5, 5 + EGG_PAUSE_S + 0.1)).toEqual({ n: 1, dropped: true });
    // first click after a reload with a saved count: starts over without an empty bar
    expect(nextEggCount(9, -Infinity, 3)).toEqual({ n: 1, dropped: false });
    // a pause before any bar: just starts over, quietly
    expect(nextEggCount(2, 5, 9)).toEqual({ n: 1, dropped: false });
  });

  it("once hatched, a pause does not take it back", async () => {
    const { nextEggCount, EGG_GOAL } = await import("./feelings");
    expect(nextEggCount(EGG_GOAL, 0, 100).n).toBe(EGG_GOAL + 1);
  });
});

describe("what he says to clicks in a row", () => {
  it("speaks once, and from the first step on there is only the secret's bar", async () => {
    const { pokeSay } = await import("./feelings");
    const says = Array.from({ length: 22 }, (_, i) => pokeSay({ n: i + 1, dropped: false }, false)?.what ?? null);
    expect(says.slice(0, 3)).toEqual(["poke", null, null]);
    expect(says.slice(3, 20).every((w) => w === "eggStep")).toBe(true);
    expect(says.slice(20)).toEqual([null, null]);
    expect(pokeSay({ n: 19, dropped: false }, false)?.egg?.done).toBe(false);
    expect(pokeSay({ n: 20, dropped: false }, false)?.egg?.done).toBe(true); // "AGORA CHEGA!" and the game, together
    expect(pokeSay({ n: 1, dropped: false }, true)?.what).toBe("angry");
  });

  it("swells with each click and lets it go after a pause", async () => {
    const { rageAt } = await import("./feelings");
    expect(rageAt(3, 0)).toBe(0);
    expect(rageAt(12, 0)).toBeGreaterThan(rageAt(8, 0));
    expect(rageAt(20, 0)).toBe(1);
    expect(rageAt(20, 2)).toBe(0);
  });
});
