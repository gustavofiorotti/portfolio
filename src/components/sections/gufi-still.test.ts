import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gazeAt, newGaze, type Look } from "../mascot/gufi-gaze";

// The still Gufi's eyes (gufi-still.css) play a fixed cut of the live look (gufi-gaze.ts, seed 5),
// generated outside the repo by projecting each pose through the still's camera. This replays the
// same plan and checks the CSS still follows it, so the two never drift apart in silence.
const css = readFileSync("src/components/sections/gufi-still.css", "utf8");
const SEED = 5;

// the same sequence as the generator (and gufi-gaze.test.ts)
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

type Key = { t: number; side: number; front: number; move: boolean };

// the plan as keyframes: the start, then for each stop its end (the move starts) and the move's end,
// until two looks at you are in and a hold up ends; a calm move back to the start closes the loop
function plannedKeys(): Key[] {
  const g = newGaze();
  const rand = seeded(SEED);
  const keys: Key[] = [{ t: 0, side: 0, front: 0, move: false }];
  let downs = 0;
  for (;;) {
    const t = g.next;
    const before: Look = { ...gazeAt(g, t - 1e-9, rand) };
    gazeAt(g, t, rand);
    const end = { ...gazeAt(g, t + g.dur, rand) };
    keys.push({ t, ...before, move: true }, { t: t + g.dur, ...end, move: false });
    if (g.liftTo === 1) downs++;
    if (t + g.dur >= 30 && downs >= 2 && g.liftTo === 0) {
      keys.push({ t: g.next, ...end, move: true }, { t: g.next + 0.7, side: 0, front: 0, move: false });
      return keys;
    }
  }
}

type CssKey = { pct: number; dx: number; dy: number; move: boolean };

function cssKeys(name: string): CssKey[] {
  const start = css.indexOf(`@keyframes ${name} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const re = /([\d.]+)% \{ transform: translate\((-?[\d.]+)%, (-?[\d.]+)%\)[^;]*; animation-timing-function: ([^;]+); \}/g;
  return [...body.matchAll(re)].map((m) => ({ pct: Number(m[1]), dx: Number(m[2]), dy: Number(m[3]), move: m[4] !== "linear" }));
}

const duration = (name: string) => Number(css.match(new RegExp(`animation: ${name} ([\\d.]+)s`))![1]);

describe("still Gufi's eyes follow the live look", () => {
  const keys = plannedKeys();
  const total = keys.at(-1)!.t;

  for (const name of ["gufi-gaze-left", "gufi-gaze-right"]) {
    it(`${name}: same length, same starts and lengths of every move and stop`, () => {
      expect(duration(name)).toBeCloseTo(total, 2);
      const cssK = cssKeys(name);
      expect(cssK).toHaveLength(keys.length);
      cssK.forEach((k, i) => {
        // keyframe offsets carry 3 decimals of a percent: 0.0005% of the cycle
        expect(Math.abs((k.pct / 100) * total - keys[i].t)).toBeLessThan(0.0005 * total);
        // a move eases (cubic in-out), a stop holds
        expect(k.move).toBe(keys[i].move);
      });
    });

    it(`${name}: every move goes the way the live look goes`, () => {
      const cssK = cssKeys(name);
      for (let i = 1; i < keys.length; i++) {
        const dSide = keys[i].side - keys[i - 1].side;
        const dx = cssK[i].dx - cssK[i - 1].dx;
        if (Math.abs(dSide) > 0.05) expect(Math.sign(dx)).toBe(Math.sign(dSide));
        // up at the dock the eyes stay at their row; looking at you they come well down
        if (keys[i].front === 0) expect(Math.abs(cssK[i].dy)).toBeLessThan(1);
        if (keys[i].front === 1) expect(cssK[i].dy).toBeGreaterThan(40);
      }
      // the loop closes on the resting pose
      expect(cssK[0]).toMatchObject({ dx: 0, dy: 0 });
      expect(cssK.at(-1)).toMatchObject({ dx: 0, dy: 0 });
    });
  }
});

describe("the still Gufi rising with the scroll", () => {
  it("keeps rising while he celebrates: the hop is added to the rise, on another property", () => {
    const happy = css.slice(css.indexOf("@supports (animation-timeline: view())")).match(/\.gufi-still\[data-happy="on"\] \{([^}]*)\}/)?.[1];
    expect(happy).toMatch(/gufi-rise[^;]*gufi-hop/);
    expect(happy).toContain("animation-timeline: --gufi-stage, auto;");
    const rise = css.slice(css.indexOf("@keyframes gufi-rise")).split("\n}")[0];
    expect(rise).not.toContain("transform");
  });
});
