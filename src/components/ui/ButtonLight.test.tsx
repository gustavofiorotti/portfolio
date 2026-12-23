import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ButtonLight } from "./ButtonLight";
import { waveMs, waveSize } from "./button-light";

const animate = vi.fn<(this: HTMLElement, frames: Keyframe[], o: KeyframeAnimationOptions) => { cancel: () => void }>(() => ({ cancel: () => {} }));
let calm = false;

/** Which layer was animated in each call: the red, its wave, the ink of the text or the beat. */
const targets = () =>
  animate.mock.contexts.map((el, i) => {
    if ((el as HTMLElement).tagName === "BUTTON") return "color" in animate.mock.calls[i][0][0] ? "ink" : "beat";
    return (el as HTMLElement).className === "btn-light-red" ? "red" : "wave";
  });

function setup() {
  const { container } = render(
    <button type="button">
      <ButtonLight />
      ok
    </button>,
  );
  const button = container.querySelector("button")!;
  vi.spyOn(button, "getBoundingClientRect").mockReturnValue({ left: 100, top: 50, width: 80, height: 40 } as DOMRect);
  return { button, wave: container.querySelector<HTMLElement>(".btn-light-wave")! };
}

describe("ButtonLight", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    calm = false;
    animate.mockClear();
    HTMLElement.prototype.animate = animate as unknown as typeof HTMLElement.prototype.animate;
    vi.stubGlobal("matchMedia", () => ({ matches: calm }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  });

  it("grows past the button from any point of it, at one speed", () => {
    expect(waveSize(200, 52)).toBe(442);
    expect(waveSize(600, 40)).toBe(1200);
    expect(waveMs(408)).toBe(1400);
  });

  it("follows the mouse, not a finger", () => {
    const { button } = setup();
    fireEvent.pointerMove(button, { pointerType: "touch", clientX: 110, clientY: 60 });
    expect(button.style.getPropertyValue("--light-x")).toBe("");
    fireEvent.pointerMove(button, { pointerType: "mouse", clientX: 130, clientY: 60 });
    expect(button.style.getPropertyValue("--light-x")).toBe("30px");
    expect(button.style.getPropertyValue("--light-y")).toBe("10px");
  });

  it("one mouse click is one wave from the pressed point, one beat and one fade", () => {
    const { button, wave } = setup();
    fireEvent.pointerDown(button, { pointerType: "mouse", button: 0, clientX: 120, clientY: 70 });
    expect(wave.style.left).toBe("20px");
    fireEvent.pointerUp(window, { pointerType: "mouse" });
    fireEvent.click(button, { detail: 1, clientX: 120, clientY: 70 });
    expect(targets()).toEqual(["wave", "red", "ink", "beat"]);
    vi.advanceTimersByTime(400);
    expect(targets()).toEqual(["wave", "red", "ink", "beat", "red", "ink"]);
  });

  it("a finger lights only on the tap, so scrolling over a button does nothing", () => {
    const { button } = setup();
    fireEvent.pointerDown(button, { pointerType: "touch", button: 0, clientX: 120, clientY: 70 });
    expect(animate).not.toHaveBeenCalled();
    fireEvent.click(button, { detail: 1, clientX: 120, clientY: 70 });
    expect(targets()).toEqual(["wave", "red", "ink", "beat"]);
  });

  it("lights under a mouse whatever the device says about hover, and goes out when it leaves", () => {
    const { button } = setup();
    fireEvent.pointerMove(button, { pointerType: "mouse", clientX: 130, clientY: 60 });
    expect(button.dataset.lit).toBe("");
    fireEvent.pointerLeave(button, { pointerType: "mouse" });
    expect(button.dataset.lit).toBeUndefined();
  });

  it("lights with mouse events alone, but not with the ones a tap sends", () => {
    const { button } = setup();
    fireEvent.mouseMove(button, { clientX: 130, clientY: 60 });
    expect(button.dataset.lit).toBe("");
    fireEvent.mouseLeave(button);
    fireEvent.pointerOver(button, { pointerType: "touch" });
    fireEvent.mouseMove(button, { clientX: 130, clientY: 60 });
    expect(button.dataset.lit).toBeUndefined();
  });

  it("marks the button while the red is there, so its gray text can stand out", () => {
    const { button } = setup();
    fireEvent.click(button, { detail: 1, clientX: 120, clientY: 70 });
    expect(button.dataset.pulse).toBe("");
    vi.advanceTimersByTime(3000);
    expect(button.dataset.pulse).toBeUndefined();
  });

  it("a click from the keyboard starts at the middle", () => {
    const { button, wave } = setup();
    fireEvent.click(button, { detail: 0 });
    expect(wave.style.left).toBe("40px");
    expect(wave.style.top).toBe("20px");
  });

  it("with less motion the red only fades in place", () => {
    calm = true;
    const { button } = setup();
    fireEvent.click(button, { detail: 1, clientX: 120, clientY: 70 });
    expect(targets()).toEqual(["red", "ink"]);
  });
});
