import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThrow, type Throw } from "./throw";
import { HOLD_MS, touchGrab } from "./touch-grab";

let pad: HTMLElement;
let th: Throw;
let stop: () => void;
const phases: string[] = [];
const clicked = vi.fn();

function touch(type: string, x: number, y: number): boolean {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(e, { changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  pad.dispatchEvent(e);
  return e.defaultPrevented;
}

// he sits at (100, 100), 40 px around
const start = (canLift = true) => {
  stop = touchGrab(pad, { canLift, th: () => th, at: (x, y) => [x / 30, -y / 30], over: (x, y) => Math.hypot(x - 100, y - 100) < 40, onPhase: (p) => phases.push(p) });
};

beforeEach(() => {
  vi.useFakeTimers();
  phases.length = 0;
  clicked.mockClear();
  th = createThrow();
  pad = document.body.appendChild(document.createElement("div"));
  pad.parentElement!.addEventListener("click", clicked);
  start();
});
afterEach(() => {
  stop();
  pad.parentElement!.removeEventListener("click", clicked);
  pad.remove();
  vi.useRealTimers();
});

describe("touchGrab", () => {
  it("lets a tap through as a poke, with a little trembling", () => {
    touch("touchstart", 100, 100);
    touch("touchmove", 103, 102);
    touch("touchend", 103, 102);
    expect(clicked).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(HOLD_MS * 2);
    expect(phases).toEqual(["down", "idle"]);
  });
  it.each([["up", 100, 80], ["down", 100, 120], ["sideways", 120, 100]])("a move %s is petting, and never scrolls the page", (_, x, y) => {
    touch("touchstart", 100, 100);
    expect(touch("touchmove", x, y)).toBe(true);
    expect(phases).toEqual(["down", "stroke"]);
  });
  it("petting stays petting: resting, or leaving him, never picks him up", () => {
    touch("touchstart", 100, 100);
    vi.advanceTimersByTime(HOLD_MS - 20);
    touch("touchmove", 110, 100);
    vi.advanceTimersByTime(HOLD_MS * 5);
    expect(touch("touchmove", 20, 300)).toBe(true);
    vi.advanceTimersByTime(HOLD_MS * 5);
    expect(th.mode).toBe("home");
    touch("touchend", 20, 300);
    expect(phases).toEqual(["down", "stroke", "idle"]);
    expect(clicked).not.toHaveBeenCalled();
  });
  it.each([15, 20, 40, 60])("a very slow stroke (%i px/s) is petting, not a hold", (speed) => {
    touch("touchstart", 100, 100);
    for (let ms = 16; ms <= 1600; ms += 16) {
      vi.advanceTimersByTime(16);
      touch("touchmove", 100 + Math.min(30, Math.round((speed * ms) / 1000)), 100);
    }
    expect(phases).toEqual(["down", "stroke"]);
  });
  it("a finger that rolls as it lands and then stays still picks him up", () => {
    touch("touchstart", 100, 100);
    vi.advanceTimersByTime(60);
    touch("touchmove", 103, 104);
    vi.advanceTimersByTime(HOLD_MS);
    expect(phases).toEqual(["down", "lifted"]);
  });
  it("holding still picks him up; letting go throws him and is not a poke", () => {
    touch("touchstart", 100, 100);
    vi.advanceTimersByTime(HOLD_MS);
    expect(th.mode).toBe("held");
    expect(touch("touchmove", 100, 40)).toBe(true);
    touch("touchend", 100, 40);
    expect(th.mode).toBe("flying");
    expect(phases).toEqual(["down", "lifted", "idle"]);
    expect(clicked).not.toHaveBeenCalled();
  });
  it("takes clicks itself, or Chrome gives the touches near his edge to the card behind him", () => {
    stop();
    const listen = vi.spyOn(pad, "addEventListener");
    start();
    expect(listen.mock.calls.map(([type]) => type)).toContain("click");
  });
  it("with reduced motion he is never picked up", () => {
    stop();
    start(false);
    touch("touchstart", 100, 100);
    vi.advanceTimersByTime(HOLD_MS * 3);
    expect(th.mode).toBe("home");
  });
});
