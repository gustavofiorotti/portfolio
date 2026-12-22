import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { celebrate } from "@/components/mascot/gufi-happy";
import { GufiStill } from "./GufiStill";

type Entry = { isIntersecting: boolean };
let fire: (e: Entry) => void = () => {};
const disconnect = vi.fn();

class FakeIO {
  constructor(cb: (entries: Entry[]) => void) {
    fire = (e) => cb([e]);
  }
  observe() {}
  disconnect = disconnect;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  disconnect.mockClear();
});

describe("still Gufi eyes", () => {
  it("hold still until on screen, move while on screen, hold again off screen", () => {
    vi.stubGlobal("IntersectionObserver", FakeIO);
    const { container, unmount } = render(<GufiStill />);
    const box = container.querySelector(".gufi-still") as HTMLElement;
    expect(box.hasAttribute("data-paused")).toBe(true);
    act(() => fire({ isIntersecting: true }));
    expect(box.hasAttribute("data-paused")).toBe(false);
    act(() => fire({ isIntersecting: false }));
    expect(box.hasAttribute("data-paused")).toBe(true);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it("has no painted-eyes picture left: two CSS eyes over the eyeless render", () => {
    vi.stubGlobal("IntersectionObserver", FakeIO);
    const { container } = render(<GufiStill />);
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelectorAll(".gufi-eye > span")).toHaveLength(2);
  });

  it("is happy when the e-mail is copied, only while on screen, and goes back to normal", () => {
    vi.useFakeTimers();
    vi.stubGlobal("IntersectionObserver", FakeIO);
    const { container } = render(<GufiStill />);
    const box = container.querySelector(".gufi-still") as HTMLElement;
    celebrate();
    expect(box.dataset.happy).toBeUndefined();
    act(() => fire({ isIntersecting: true }));
    celebrate();
    expect(box.dataset.happy).toBe("on");
    vi.advanceTimersByTime(2400);
    expect(box.dataset.happy).toBe("off");
    vi.advanceTimersByTime(250);
    expect(box.dataset.happy).toBeUndefined();
    vi.useRealTimers();
  });
});
