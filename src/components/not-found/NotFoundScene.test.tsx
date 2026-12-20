import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIT_MS, NotFoundScene, OFF_MS } from "./NotFoundScene";

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }));
}

/** Digit levels ("l0,l1,l2") seen on the root over `ms` of fake time, sampled every 20 ms. */
function sampleLed(root: HTMLElement, ms: number) {
  const seen = new Set<string>();
  for (let t = 0; t < ms; t += 20) {
    act(() => void vi.advanceTimersByTime(20));
    seen.add([0, 1, 2].map((i) => root.style.getPropertyValue(`--l${i}`)).join(","));
  }
  return seen;
}
const STEADY = "1.000,1.000,1.000";

describe("NotFoundScene", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no 2D canvas: the dark room just skips drawing
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    window.history.pushState({}, "", "/projetos/antigo");
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("echoes the typed address and says it is wrong or does not exist, in PT and EN", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    expect(container.querySelector(".nf-path")?.textContent).toBe("gus.poke.site/projetos/antigo");
    expect(screen.getByText("Este endereço está errado ou não existe.")).toBeTruthy();
    expect(screen.getByText("This address is wrong or doesn’t exist.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Voltar ao início" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/en");
  });

  it("names the switch in English under /en", () => {
    stubMotion(false);
    window.history.pushState({}, "", "/en/nothing");
    render(<NotFoundScene />);
    expect(screen.getByRole("button", { name: "Light switch" })).toBeTruthy();
  });

  it("shows the site's brand logo, the plush with its eyes", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    expect(container.querySelector(".nf-brand image")?.getAttribute("href")).toBe("/brand/logo-3d.webp");
    expect(container.querySelectorAll(".nf-brand ellipse")).toHaveLength(2);
  });

  it("lets Tab reach Voltar ao início before the switch", () => {
    stubMotion(false);
    render(<NotFoundScene />);
    const home = screen.getByRole("link", { name: "Voltar ao início" });
    const sw = screen.getByRole("button", { name: "Interruptor de luz" });
    expect(home.compareDocumentPosition(sw) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("turns the room light on for a few seconds, then Bobby turns it off", () => {
    stubMotion(false);
    render(<NotFoundScene />);
    const sw = screen.getByRole("button", { name: "Interruptor de luz" });
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    // the name stays put: the pressed state alone says whether the light is on
    expect(sw.getAttribute("aria-label")).toBe("Interruptor de luz");
    act(() => void vi.advanceTimersByTime(LIT_MS));
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    // his hand reaches the switch and presses it
    act(() => void vi.advanceTimersByTime(OFF_MS - LIT_MS - 20));
    expect(sw.getAttribute("aria-pressed")).toBe("true");
    act(() => void vi.advanceTimersByTime(40));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("holds the LED steady while the room is lit", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    const seen = sampleLed(container.firstChild as HTMLElement, LIT_MS - 100);
    expect([...seen]).toEqual([STEADY]);
  });

  it("fails one digit at a time in the dark, and never with reduced motion", () => {
    stubMotion(false);
    const lively = render(<NotFoundScene />);
    const states = [...sampleLed(lively.container.firstChild as HTMLElement, 15000)].map((s) => s.split(",").map(Number));
    const failing = states.filter((levels) => levels.some((v) => v < 1));
    expect(failing.length).toBeGreaterThan(0);
    // while one digit fails, the other two hold
    expect(failing.every((levels) => levels.filter((v) => v < 1).length === 1)).toBe(true);
    lively.unmount();

    stubMotion(true);
    const calm = render(<NotFoundScene />);
    expect([...sampleLed(calm.container.firstChild as HTMLElement, 12000)]).toEqual([STEADY]);
  });
});
