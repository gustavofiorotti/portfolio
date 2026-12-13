import { describe, expect, it } from "vitest";
import { GAZE_MOVE, gazeAt, newGaze } from "./gufi-gaze";

// a fixed sequence, so every run reads the same plan
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function run(seconds: number, seed = 7, step = 1 / 60) {
  const g = newGaze();
  const rand = seeded(seed);
  const values: number[] = [];
  for (let t = 0; t <= seconds; t += step) values.push(gazeAt(g, t, rand));
  return values;
}

describe("footer Gufi gaze", () => {
  it("starts centred and holds before the first glance", () => {
    const v = run(1.1);
    expect(v.every((x) => x === 0)).toBe(true);
  });

  it("stays within both sides", () => {
    const v = run(120);
    expect(Math.max(...v)).toBeLessThanOrEqual(1);
    expect(Math.min(...v)).toBeGreaterThanOrEqual(-1);
    // it really looks to both sides, not just a twitch
    expect(Math.max(...v)).toBeGreaterThan(0.5);
    expect(Math.min(...v)).toBeLessThan(-0.5);
  });

  it("moves in quick glances between stops of uneven length", () => {
    const step = 1 / 60;
    const v = run(120, 3, step);
    const stops: number[] = [];
    const moves: number[] = [];
    let len = 0;
    let moving = false;
    for (let i = 1; i < v.length; i++) {
      const now = v[i] !== v[i - 1];
      if (now !== moving) {
        (moving ? moves : stops).push(len);
        len = 0;
        moving = now;
      }
      len += step;
    }
    // every glance lasts about GAZE_MOVE
    for (const m of moves.slice(1)) expect(m).toBeLessThanOrEqual(GAZE_MOVE + 2 * step);
    // the stops are not a steady swing: their lengths spread over more than a second
    const inner = stops.slice(1);
    expect(Math.max(...inner) - Math.min(...inner)).toBeGreaterThan(1);
    expect(Math.min(...inner)).toBeGreaterThan(0.3);
  });

  it("never jumps: a frame changes the gaze by less than a full glance would", () => {
    const v = run(60, 11);
    for (let i = 1; i < v.length; i++) expect(Math.abs(v[i] - v[i - 1])).toBeLessThan(0.5);
  });
});
