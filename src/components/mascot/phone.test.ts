import { beforeEach, describe, expect, it } from "vitest";
import { bobbyOff, chokes, createChoke, forgive } from "./phone";
import { isBusy, phoneGap, rests, scrolling } from "./FrameDriver";
import { bulbHand } from "./hands";
import { bulbLight } from "./bulb-light";
import { createThrow, lift, move } from "./throw";
import { createPressRequest } from "./press";

describe("bobbyOff", () => {
  beforeEach(() => sessionStorage.clear());
  it("?bobby=0 takes him out for the visit, any other value brings him back", () => {
    expect(bobbyOff("")).toBe(false);
    expect(bobbyOff("?bobby=0")).toBe(true);
    expect(bobbyOff("")).toBe(true);
    expect(bobbyOff("?bobby=1")).toBe(false);
  });
});

describe("forgive", () => {
  it("pulls a tap on his edge onto him, and leaves the rest of the screen alone", () => {
    expect(Math.hypot(...forgive(0, 1.1))).toBeLessThan(0.92); // his skin's radius
    expect(forgive(3, 0)).toEqual([3, 0]);
  });
  it("keeps a stroke on him wherever the finger goes", () => {
    expect(Math.hypot(...forgive(6, -4, true))).toBeCloseTo(0.75);
  });
});

describe("the bulb", () => {
  it("is held up, dips in the middle of a press and comes back", () => {
    expect(bulbHand(1, 0)[1]).toBeCloseTo(0.92);
    expect(bulbHand(0.35, 0)[1]).toBeLessThan(0.7);
  });
  it("catches with one blink and stays lit; goes off plainly", () => {
    expect(bulbLight(true, 60)).toBe(0.35);
    expect(bulbLight(true, 59)).toBeGreaterThan(0.9);
    expect(bulbLight(true, Infinity)).toBe(1);
    expect(bulbLight(false, Infinity)).toBe(0);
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

describe("the frames on a phone", () => {
  const make = (over: object = {}, lastMove = 0) => ({
    pointer: { current: { lastMove } },
    press: { current: createPressRequest() },
    th: { current: createThrow() },
    layout: { current: { rootX: 0, rootY: 0, bounds: { left: 0, right: 0, floor: 0 }, progress: 0, walk: 0, moving: false, headX: 0, headY: 0, phone: { box: document.body, w: 390, h: 700 }, ...over } },
    greet: { current: 0 },
  });
  const now = 100_000;
  it("never stop because the page scrolls (the scroll counts as someone being there)", () => {
    expect(rests(make({}, now), now)).toBe(false);
  });
  it("go at full speed for a touch on him, not for a finger scrolling the page", () => {
    expect(isBusy(make({}, now), now)).toBe(false);
    expect(isBusy(make({ touchedAt: now - 100 }, now), now)).toBe(true);
  });
  it("are fewer while the page scrolls, and its slowness is not held against him", () => {
    const at = (scrolledAt?: number) => make({ scrolledAt }).layout.current;
    expect(scrolling(at(), now)).toBe(false);
    expect(scrolling(at(now - 50), now)).toBe(true);
    expect(scrolling(at(now - 1000), now)).toBe(false);
    expect(phoneGap(at(now - 50), now)).toBeGreaterThan(phoneGap(at(), now));
  });
  it("stop after a long nap", () => {
    expect(rests(make({}, now - 60_000), now)).toBe(true);
    expect(rests(make({}, now - 25_000), now)).toBe(false);
  });
  it("go on in the air, and for a press", () => {
    const s = make({}, now - 60_000);
    s.press.current.pending = 1;
    expect(rests(s, now)).toBe(false);
    const f = make({}, now - 60_000);
    f.th.current.mode = "flying";
    expect(rests(f, now)).toBe(false);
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
