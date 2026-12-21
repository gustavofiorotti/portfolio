import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { offDelay } from "./bobby-slam";
import { NotFoundScene } from "./NotFoundScene";

/** Pointer `id` pushes the rocker up 28 px from y 300 (past 70%: the light comes on) and keeps holding it. */
function pullAndHold(sw: HTMLElement, id = 1) {
  fireEvent.pointerDown(sw, { pointerId: id, clientY: 300 });
  for (let y = -4; y >= -28; y -= 4) {
    vi.advanceTimersByTime(16);
    fireEvent.pointerMove(sw, { pointerId: id, clientY: 300 + y });
  }
}
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("holding the switch keeps the light on", () => {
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
    return { sw, mood: () => container.querySelector(".nf-bobby")?.getAttribute("data-mood"), root: container.querySelector(".nf-root")! };
  };
  const lit = (sw: HTMLElement) => sw.getAttribute("aria-pressed");

  it("Bobby waits while the switch is held, and answers once it is let go", () => {
    const { sw, mood } = setup();
    pullAndHold(sw);
    expect(lit(sw)).toBe("true");
    wait(5000);
    // still on, and Bobby hasn't started: no shock, no anger, no hand
    expect(lit(sw)).toBe("true");
    expect(mood()).toBe("calm");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 272 });
    fireEvent.click(sw, { detail: 1 });
    expect(mood()).toBe("shock");
    wait(offDelay(false, false) - 50);
    expect(lit(sw)).toBe("true");
    wait(100);
    expect(lit(sw)).toBe("false");
  });

  it.each([
    ["pointercancel", (sw: HTMLElement) => fireEvent.pointerCancel(sw, { pointerId: 1 })],
    ["a lost capture", (sw: HTMLElement) => fireEvent.lostPointerCapture(sw, { pointerId: 1 })],
    ["the window losing focus", () => fireEvent.blur(window)],
  ])("%s counts as letting go", (_name, letGo) => {
    const { sw } = setup();
    pullAndHold(sw);
    wait(3000);
    letGo(sw);
    wait(offDelay(false, false) + 50);
    expect(lit(sw)).toBe("false");
  });

  it("a second pointer neither grabs the switch nor lets the first one go", () => {
    const { sw, mood } = setup();
    pullAndHold(sw, 1);
    fireEvent.pointerDown(sw, { pointerId: 2, clientY: 300 });
    fireEvent.pointerUp(sw, { pointerId: 2, clientY: 300 });
    wait(4000);
    expect(lit(sw)).toBe("true");
    expect(mood()).toBe("calm");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 272 });
    wait(offDelay(false, false) + 50);
    expect(lit(sw)).toBe("false");
  });

  it("a plain click and the keyboard still get Bobby's answer at once", () => {
    const { sw, mood } = setup();
    fireEvent.click(sw, { detail: 1 });
    expect(mood()).toBe("shock");
    wait(offDelay(false, false) + 50);
    expect(lit(sw)).toBe("false");
    wait(5000);
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    fireEvent.click(sw, { detail: 0 });
    expect(mood()).toBe("shock");
  });

  it("a held light is not Bobby's second time until he does turn it off: the 4 falls on the second off", () => {
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    const { sw, root } = setup();
    // first time: held for long, then let go
    pullAndHold(sw);
    wait(6000);
    expect(root.getAttribute("data-tilt")).toBe("false");
    fireEvent.pointerUp(sw, { pointerId: 1, clientY: 272 });
    fireEvent.click(sw, { detail: 1 });
    wait(4500);
    expect(lit(sw)).toBe("false");
    expect(root.getAttribute("data-tilt")).toBe("false");
    // second time: held again, nothing falls while held
    pullAndHold(sw, 3);
    wait(6000);
    expect(root.getAttribute("data-tilt")).toBe("false");
    fireEvent.pointerUp(sw, { pointerId: 3, clientY: 272 });
    wait(5000);
    expect(root.getAttribute("data-tilt")).toBe("true");
  });
});
