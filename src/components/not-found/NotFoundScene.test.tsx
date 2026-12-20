import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIT_MS, NotFoundScene } from "./NotFoundScene";

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }));
}

/** LED levels seen on the root over `ms` of fake time, sampled every 20 ms. */
function sampleLed(root: HTMLElement, ms: number) {
  const seen = new Set<string>();
  for (let t = 0; t < ms; t += 20) {
    act(() => void vi.advanceTimersByTime(20));
    seen.add(root.style.getPropertyValue("--led"));
  }
  return seen;
}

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
    act(() => void vi.advanceTimersByTime(400));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("holds the LED steady while the room is lit", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    const seen = sampleLed(container.firstChild as HTMLElement, LIT_MS - 100);
    expect([...seen]).toEqual(["1.000"]);
  });

  it("flickers in the dark, and never with reduced motion", () => {
    stubMotion(false);
    const lively = render(<NotFoundScene />);
    expect([...sampleLed(lively.container.firstChild as HTMLElement, 12000)].some((v) => Number(v) < 1)).toBe(true);
    lively.unmount();

    stubMotion(true);
    const calm = render(<NotFoundScene />);
    expect([...sampleLed(calm.container.firstChild as HTMLElement, 12000)]).toEqual(["1.000"]);
  });
});
