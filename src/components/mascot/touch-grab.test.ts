import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThrow, type Throw } from "./throw";
import { HOLD_MS, touchGrab } from "./touch-grab";

let pad: HTMLElement;
let th: Throw;
let stop: () => void;
const lifted = vi.fn();
const clicked = vi.fn();

function touch(type: string, x: number, y: number): boolean {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(e, { changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  pad.dispatchEvent(e);
  return e.defaultPrevented;
}

beforeEach(() => {
  vi.useFakeTimers();
  lifted.mockClear();
  clicked.mockClear();
  th = createThrow();
  pad = document.body.appendChild(document.createElement("div"));
  pad.parentElement!.addEventListener("click", clicked);
  // he sits at (100, 100), 40 px around
  stop = touchGrab(pad, { th: () => th, at: (x, y) => [x / 30, -y / 30], over: (x, y) => Math.hypot(x - 100, y - 100) < 40, onLift: lifted, onDrop: () => {} });
});
afterEach(() => {
  stop();
  pad.parentElement!.removeEventListener("click", clicked);
  pad.remove();
  vi.useRealTimers();
});

describe("touchGrab", () => {
  it("leaves a vertical swipe to the page, even a slow one", () => {
    touch("touchstart", 100, 100);
    expect(touch("touchmove", 102, 85)).toBe(false);
    vi.advanceTimersByTime(HOLD_MS * 2);
    expect(touch("touchmove", 102, 20)).toBe(false);
    expect(lifted).not.toHaveBeenCalled();
    expect(th.mode).toBe("home");
  });
  it("lets a tap through as a poke", () => {
    touch("touchstart", 100, 100);
    touch("touchend", 100, 100);
    pad.click();
    expect(clicked).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(HOLD_MS * 2);
    expect(lifted).not.toHaveBeenCalled();
  });
  it("pets while the finger stays over him, and picks him up once it leaves", () => {
    touch("touchstart", 100, 100);
    expect(touch("touchmove", 120, 100)).toBe(true);
    touch("touchmove", 80, 100);
    expect(th.mode).toBe("home");
    touch("touchmove", 40, 100);
    expect(th.mode).toBe("held");
  });
  it("holding picks him up in any direction; letting go throws him and is not a poke", () => {
    touch("touchstart", 100, 100);
    vi.advanceTimersByTime(HOLD_MS);
    expect(th.mode).toBe("held");
    expect(touch("touchmove", 100, 40)).toBe(true);
    touch("touchend", 100, 40);
    expect(th.mode).toBe("flying");
    pad.click();
    expect(clicked).not.toHaveBeenCalled();
  });
});
