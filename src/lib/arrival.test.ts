import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startReveals, whileArriving } from "./arrival";

let leave: (el: Element, top: number) => void;
const place = (el: Element, top: number) => vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top, bottom: top + 200 } as DOMRect);

describe("arriving in the middle of the page", () => {
  let stop = () => {};
  beforeEach(() => {
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb: (e: unknown[]) => void) { leave = (target, top) => cb([{ target, isIntersecting: false, boundingClientRect: { top } }]); }
      observe() {}
      disconnect() {}
    });
    document.body.innerHTML = '<p class="reveal" id="a"></p><p class="reveal" id="b"></p>';
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const [a, b] = [() => document.getElementById("a")!, () => document.getElementById("b")!];

  it("what is on the screen is whole at once; what is below still rises", () => {
    place(a(), 700);
    place(b(), 900);
    stop = startReveals();
    expect(a().dataset.here).toBe("");
    expect(b().dataset.here).toBeUndefined();
    expect(document.documentElement.dataset.reveals).toBe("");
  });

  it("follows the browser's own jump to the anchor, and stops at the visitor's first touch", () => {
    place(a(), 900);
    place(b(), 2000);
    stop = startReveals();
    place(a(), 300);
    dispatchEvent(new Event("scroll"));
    expect(a().dataset.here).toBe("");
    dispatchEvent(new Event("wheel"));
    place(b(), 700);
    dispatchEvent(new Event("scroll"));
    expect(b().dataset.here).toBeUndefined();
  });

  it("rises again after leaving by the bottom, not by the top", () => {
    place(a(), 100);
    place(b(), 400);
    stop = startReveals();
    leave(a(), -300);
    leave(b(), 850);
    expect(a().dataset.here).toBe("");
    expect(b().dataset.here).toBeUndefined();
  });

  it("is over a moment after the page has loaded, even if nothing says the visitor took over", () => {
    vi.useFakeTimers();
    const look = vi.fn();
    stop = whileArriving(look);
    vi.advanceTimersByTime(2000);
    dispatchEvent(new Event("scroll"));
    expect(look).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(600);
    dispatchEvent(new Event("scroll"));
    expect(look).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("stops when told to", () => {
    const look = vi.fn();
    whileArriving(look)();
    dispatchEvent(new Event("scroll"));
    expect(look).toHaveBeenCalledTimes(1);
  });
});
