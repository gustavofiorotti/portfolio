import { beforeEach, describe, expect, it } from "vitest";
import { chokes, createChoke, phoneFor, TUCK } from "./phone";
import { rests } from "./FrameDriver";
import { walkTarget } from "./walk";
import { createThrow, lift, move } from "./throw";
import { createPressRequest } from "./press";

describe("phoneFor", () => {
  beforeEach(() => sessionStorage.clear());
  it("reads ?bobby= and keeps it for the visit", () => {
    expect(phoneFor("").id).toBe("1");
    expect(phoneFor("?bobby=3").id).toBe("3");
    expect(phoneFor("").id).toBe("3");
    expect(phoneFor("?bobby=9").id).toBe("3");
  });
});

describe("chokes", () => {
  const run = (ms: number, frames: number) => {
    const c = createChoke();
    return Array.from({ length: frames }, () => chokes(c, ms)).some(Boolean);
  };
  it("gives up on a phone that stays under 20 fps", () => expect(run(70, 200)).toBe(true));
  it("keeps going at 30 fps (low power mode)", () => expect(run(34, 500)).toBe(false));
  it("gives up within seconds on a phone at 2 fps", () => expect(run(500, 12)).toBe(true));
  it("forgives one long frame (hidden tab)", () => {
    const c = createChoke();
    const frames = Array.from({ length: 400 }, (_, i) => (i === 100 ? 60_000 : 16));
    expect(frames.some((ms) => chokes(c, ms))).toBe(false);
  });
});

describe("rests", () => {
  const make = (over: object = {}, lastMove = 0) => ({
    pointer: { current: { lastMove } },
    press: { current: createPressRequest() },
    th: { current: createThrow() },
    layout: { current: { rootX: 0, rootY: 0, bounds: { left: 0, right: 0, floor: 0 }, progress: 0, walk: 0, moving: false, headX: 0, headY: 0, phone: true, ...over } },
    greet: { current: 0 },
  });
  const now = 100_000;
  it("while the page scrolls, on phones only", () => {
    expect(rests(make({ scrolledAt: now - 50 }, now), now)).toBe(true);
    expect(rests(make({ scrolledAt: now - 500 }, now), now)).toBe(false);
    expect(rests(make({ scrolledAt: now - 50, phone: false }, now), now)).toBe(false);
  });
  it("but follows his corner when the browser bar shrinks mid-scroll", () => {
    expect(rests(make({ scrolledAt: now, resizedAt: now - 100 }, now), now)).toBe(false);
  });
  it("not in the air, however much the page scrolls", () => {
    const s = make({ scrolledAt: now }, now);
    s.th.current.mode = "flying";
    expect(rests(s, now)).toBe(false);
  });
  it("under the footer once he got there, and after a long nap", () => {
    expect(rests(make({ tuck: true, walk: 0 }, now), now)).toBe(false);
    expect(rests(make({ tuck: true, walk: -TUCK }, now), now)).toBe(true);
    expect(rests(make({}, now - 60_000), now)).toBe(true);
    expect(rests(make({}, now - 25_000), now)).toBe(false);
  });
  it("wakes for a press of the switch", () => {
    const s = make({ tuck: true, walk: -TUCK }, now);
    s.press.current.pending = 1;
    expect(rests(s, now)).toBe(false);
  });
});

describe("walkTarget", () => {
  const o = { phone: true, tuck: false, atSwitch: false, still: false, progress: 1, height: 800, ppu: 30 };
  it("stays in the corner on a phone, and comes up from under the footer for the switch", () => {
    expect(walkTarget(o)).toBe(0);
    expect(walkTarget({ ...o, tuck: true })).toBe(-TUCK);
    expect(walkTarget({ ...o, tuck: true, atSwitch: true })).toBe(0);
  });
  it("follows the scroll on the desktop", () => {
    expect(walkTarget({ ...o, phone: false })).toBeCloseTo(-7);
    expect(walkTarget({ ...o, phone: false, still: true })).toBe(0);
  });
});

describe("lift", () => {
  it("hangs him over the finger and keeps him there as it moves", () => {
    const s = createThrow();
    lift(s, 2, 1, 0.9);
    expect([s.mode, s.tx, s.ty]).toEqual(["held", 0, 0.9]);
    move(s, 5, 3, 0);
    expect([s.tx, s.ty]).toEqual([3, 2.9]);
  });
});
