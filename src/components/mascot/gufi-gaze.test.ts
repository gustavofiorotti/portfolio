import { describe, expect, it } from "vitest";
import { EYE_TILT, EYE_TILT_FRONT, GAZE_MOVE, LOOK_SHIFT, gazeAt, newGaze } from "./gufi-gaze";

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
  const side: number[] = [];
  const front: number[] = [];
  for (let t = 0; t <= seconds; t += step) {
    const l = gazeAt(g, t, rand);
    side.push(l.side);
    front.push(l.front);
  }
  return { side, front };
}

// lengths (s) of the runs where the look moves and where it holds
function runs(side: number[], front: number[], step: number) {
  const stops: number[] = [];
  const moves: number[] = [];
  let len = 0;
  let moving = false;
  for (let i = 1; i < side.length; i++) {
    const now = side[i] !== side[i - 1] || front[i] !== front[i - 1];
    if (now !== moving) {
      (moving ? moves : stops).push(len);
      len = 0;
      moving = now;
    }
    len += step;
  }
  return { stops, moves };
}

describe("footer Gufi gaze", () => {
  it("starts looking up, centred, and holds before the first glance", () => {
    const { side, front } = run(1.4);
    expect(side.every((x) => x === 0)).toBe(true);
    expect(front.every((x) => x === 0)).toBe(true);
  });

  it("stays within both sides", () => {
    const { side } = run(120);
    expect(Math.max(...side)).toBeLessThanOrEqual(1);
    expect(Math.min(...side)).toBeGreaterThanOrEqual(-1);
    // it really looks to both sides, not just a twitch
    expect(Math.max(...side)).toBeGreaterThan(0.5);
    expect(Math.min(...side)).toBeLessThan(-0.5);
  });

  it("moves calmly, between stops of uneven length", () => {
    const step = 1 / 60;
    const { side, front } = run(180, 3, step);
    const { stops, moves } = runs(side, front, step);
    // every move takes a calm GAZE_MOVE, or LOOK_SHIFT down to you and back, never a quick jump
    for (const m of moves.slice(1)) {
      expect(m).toBeGreaterThanOrEqual(GAZE_MOVE - 2 * step);
      expect(m).toBeLessThanOrEqual(LOOK_SHIFT + 2 * step);
    }
    // the stops are not a steady swing: their lengths spread over more than two seconds
    const inner = stops.slice(1);
    expect(Math.max(...inner) - Math.min(...inner)).toBeGreaterThan(2);
    expect(Math.min(...inner)).toBeGreaterThan(0.9);
  });

  it("now and then looks down at you, straight on, and back up", () => {
    const { side, front } = run(180, 5);
    const at = front.map((f, i) => (f === 1 ? i : -1)).filter((i) => i >= 0);
    expect(at.length).toBeGreaterThan(0);
    // straight at you: centred while down
    for (const i of at) expect(side[i]).toBe(0);
    // more than once in three minutes, and most of the time up, reading
    const downs = front.filter((f, i) => f === 1 && front[i - 1] !== 1).length;
    expect(downs).toBeGreaterThanOrEqual(3);
    expect(at.length / front.length).toBeLessThan(0.4);
    expect(Math.min(...front)).toBe(0);
    expect(Math.max(...front)).toBe(1);
  });

  it("only moves side to side while looking up", () => {
    const { side, front } = run(180, 9);
    for (let i = 1; i < side.length; i++) if (side[i] !== side[i - 1] && front[i - 1] === 1) throw new Error(`moved sideways at you, frame ${i}`);
  });

  it("looks at you from a spot that still leaves fur under the eyes", () => {
    // lower than variant A, higher than before it (-0.5, cut by the medium crop)
    expect(EYE_TILT_FRONT).toBeGreaterThan(EYE_TILT);
    expect(EYE_TILT_FRONT).toBeLessThan(-0.5);
  });

  it("never jumps: a frame changes the look by less than a tenth of the way", () => {
    const { side, front } = run(120, 11);
    for (let i = 1; i < side.length; i++) {
      expect(Math.abs(side[i] - side[i - 1])).toBeLessThan(0.1);
      expect(Math.abs(front[i] - front[i - 1])).toBeLessThan(0.1);
    }
  });
});
