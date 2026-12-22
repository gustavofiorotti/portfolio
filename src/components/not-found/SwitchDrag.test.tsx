import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIT_MS } from "./bobby-slam";
import { NotFoundScene } from "./NotFoundScene";

/** The switch's rocker pushed by pointer `id` from y 300 by `dy` px, in steps of 4 px `ms` apart (fake clock). */
function drag(sw: HTMLElement, dy: number, { id = 1, ms = 16, release = true } = {}) {
  fireEvent.pointerDown(sw, { pointerId: id, clientY: 300 });
  const step = Math.sign(dy) * 4;
  for (let y = step; Math.abs(y) <= Math.abs(dy); y += step) {
    vi.advanceTimersByTime(ms);
    fireEvent.pointerMove(sw, { pointerId: id, clientY: 300 + y });
  }
  if (!release) return;
  fireEvent.pointerUp(sw, { pointerId: id, clientY: 300 + dy });
  // the pointer's own click follows (detail 1: not a keyboard press)
  fireEvent.click(sw, { detail: 1 });
}

describe("the switch as a lever", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete (Element.prototype as Partial<Element>).animate;
  });
  const setup = () => {
    const { container } = render(<NotFoundScene />);
    const sw = screen.getByRole("button", { name: "Interruptor de luz" });
    return { sw, rocker: container.querySelector<HTMLElement>(".mascot-rocker")! };
  };

  it("follows the pointer and turns the light on from a light pull", () => {
    const { sw, rocker } = setup();
    drag(sw, -16, { ms: 16, release: false });
    expect(rocker.style.transform).toMatch(/rotateX\(/);
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    // a pause, then a slow release: no flick needed, 16 of 40 px is past a third
    vi.advanceTimersByTime(300);
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 284 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    // back to the CSS rest angle of the lit switch
    expect(rocker.style.transform).toBe("");
  });

  it("turns on during the drag once pushed most of the way, without letting go", () => {
    const { sw, rocker } = setup();
    drag(sw, -28, { ms: 16, release: false });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    expect(rocker.dataset.on).toBe("false");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 272 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it("springs back without turning anything on from a short drag", () => {
    const { sw, rocker } = setup();
    drag(sw, -12, { ms: 60 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    expect(rocker.style.transform).toBe("");
    expect(rocker.dataset.on).toBe("true");
  });

  it("turns it on from a short flick up", () => {
    const { sw } = setup();
    drag(sw, -8, { ms: 4 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it("is no flick when the pointer stopped before letting go", () => {
    const { sw } = setup();
    drag(sw, -12, { ms: 4, release: false });
    vi.advanceTimersByTime(300);
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 288 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("only flexes when dragged down", () => {
    const { sw } = setup();
    drag(sw, 40, { ms: 4 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("still turns on from a plain click and from the keyboard", () => {
    const { sw } = setup();
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 302 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(sw, { detail: 0 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    // a drag that ended with no click of its own doesn't swallow the next keyboard press
    drag(sw, -12, { ms: 60, release: false });
    fireEvent.pointerCancel(sw, { pointerId: 1 });
    fireEvent.click(sw, { detail: 0 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it("follows one pointer only: a second finger neither moves nor releases it", () => {
    const { sw, rocker } = setup();
    drag(sw, -12, { ms: 60, release: false });
    const angle = rocker.style.transform;
    fireEvent.pointerDown(sw, { pointerId: 2, clientY: 300 });
    fireEvent.pointerMove(sw, { pointerId: 2, clientY: 200 });
    fireEvent.pointerUp(sw, { pointerId: 2, clientY: 200 });
    expect(rocker.style.transform).toBe(angle);
    fireEvent.pointerMove(sw, { pointerId: 1, clientY: 260 });
    vi.advanceTimersByTime(500);
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 260 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it("cancelled mid-drag (pointercancel), it springs back and stays off", () => {
    const { sw, rocker } = setup();
    drag(sw, -24, { ms: 60, release: false });
    fireEvent.pointerCancel(sw, { pointerId: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    expect(rocker.style.transform).toBe("");
  });

  it("can't be grabbed while Bobby's hand is out", () => {
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    const { sw, rocker } = setup();
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(LIT_MS + 200));
    drag(sw, -40, { ms: 60, release: false });
    expect(rocker.style.transform).toBe("");
  });

  it("ignores a press begun while the 4 falls, even let go after it landed", () => {
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    const { sw } = setup();
    const root = sw.closest(".nf-root")!;
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(4000));
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(2000));
    // the 4 is falling now
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    act(() => void vi.advanceTimersByTime(3000));
    expect(root.getAttribute("data-tilt")).toBe("true");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 300 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    // a new press works again
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  /** Moves pointer 1 from `from` to `to` in 4 px steps. */
  const slide = (sw: HTMLElement, from: number, to: number) => {
    if (to === from) return;
    const step = Math.sign(to - from) * 4;
    for (let y = from + step; Math.abs(y - from) <= Math.abs(to - from); y += step) {
      vi.advanceTimersByTime(16);
      fireEvent.pointerMove(sw, { pointerId: 1, clientY: y });
    }
  };

  it("held, it goes on pushed up and off pulled down, as many times as wanted", () => {
    const { sw, rocker } = setup();
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    let y = 300;
    for (let i = 0; i < 4; i++) {
      slide(sw, y, y - 40);
      y -= 40;
      expect(sw.getAttribute("aria-pressed")).toBe("true");
      expect(rocker.dataset.on).toBe("false");
      slide(sw, y, y + 40);
      y += 40;
      expect(sw.getAttribute("aria-pressed")).toBe("false");
      expect(rocker.dataset.on).toBe("true");
    }
    // let go in the dark: it stays off, and Bobby has nothing to answer
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: y });
    fireEvent.click(sw, { detail: 1 });
    act(() => void vi.advanceTimersByTime(5000));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("goes off from where the pointer turned back, however far up it went", () => {
    const { sw } = setup();
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    slide(sw, 300, 100);
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    slide(sw, 100, 128);
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("stays on through a small wobble while held", () => {
    const { sw } = setup();
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    slide(sw, 300, 260);
    slide(sw, 260, 272);
    slide(sw, 272, 260);
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it("pulls down a light turned on by a click", () => {
    const { sw } = setup();
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    drag(sw, 20, { ms: 16 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("Bobby turning it off under a held pointer leaves the next pull to start from the dark", () => {
    const { sw } = setup();
    fireEvent.click(sw, { detail: 1 });
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    act(() => void vi.advanceTimersByTime(4000));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    fireEvent.pointerMove(sw, { pointerId: 1, clientY: 301 });
    slide(sw, 301, 269);
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });

  it.each([20, 8, 0])("Bobby turning it off mid-pull (%i px down), the pointer let go without moving again leaves it off", (dy) => {
    const { sw, rocker } = setup();
    fireEvent.click(sw, { detail: 1 });
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    slide(sw, 300, 300 + dy);
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    act(() => void vi.advanceTimersByTime(4000));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 300 + dy });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    // the rocker rests as in the dark
    expect(rocker.dataset.on).toBe("true");
    expect(rocker.style.transform).toBe("");
  });

  it("a tremble of the held pointer after Bobby turned it off doesn't make letting go a click", () => {
    const { sw } = setup();
    fireEvent.click(sw, { detail: 1 });
    fireEvent.pointerDown(sw, { pointerId: 1, clientY: 300 });
    act(() => void vi.advanceTimersByTime(4000));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    fireEvent.pointerMove(sw, { pointerId: 1, clientY: 302 });
    fireEvent.pointerMove(sw, { pointerId: 1, clientY: 301 });
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 301 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    // the next click is a click again
    fireEvent.pointerDown(sw, { pointerId: 2, clientY: 300 });
    fireEvent.pointerUp(sw, { pointerId: 2, clientY: 300 });
    fireEvent.click(sw, { detail: 1 });
    expect(sw.getAttribute("aria-pressed")).toBe("true");
  });
});
