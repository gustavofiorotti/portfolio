import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIT_MS, offDelay } from "./bobby-slam";
import { LOOSE_LETTERS } from "./AddressLine";
import { NotFoundScene } from "./NotFoundScene";

const OFF_MS = offDelay(false, false);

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
    // screen readers get the whole address; the drawn letters are hidden from them
    expect(container.querySelector(".nf-path .sr-only")?.textContent).toBe("gus.poke.site/projetos/antigo");
    expect(container.querySelector(".nf-path [aria-hidden]")?.textContent).toBe("gus.poke.site/projetos/antigo");
    expect(container.querySelector(".nf-message .sr-only")?.textContent).toBe("Este endereço está errado ou não existe mais.This address is wrong or doesn’t exist anymore.");
    expect(screen.getByRole("link", { name: "Voltar ao início" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/en");
  });

  it("keeps the plain room when the browser has no WebGL (the 3D never loads)", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    act(() => void vi.advanceTimersByTime(3000));
    expect((container.firstChild as HTMLElement).dataset.room).toBeUndefined();
    expect(container.querySelector(".nf-gl")).toBeNull();
  });

  it("shows Bobby as the home page's plush, his hand a picture of its own", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    expect(container.querySelector(".nf-bobby img")?.getAttribute("src")).toBe("/not-found/bobby-home.webp");
    expect(container.querySelector(".nf-hand")).toBeTruthy();
  });

  it("keeps the flashlight on for the first finger when a second one lets go", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    const root = container.firstChild as HTMLElement;
    // while the light is held, a long press doesn't open the context menu
    const held = () => !fireEvent.contextMenu(root);
    fireEvent.pointerDown(root, { pointerId: 1 });
    fireEvent.pointerDown(root, { pointerId: 2 });
    fireEvent.pointerUp(root, { pointerId: 2 });
    expect(held()).toBe(true);
    fireEvent.pointerUp(root, { pointerId: 1 });
    expect(held()).toBe(false);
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

  it("turns the room light on, and Bobby, angry, turns it off a moment later", () => {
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

  /** Lights on, then waits until Bobby has turned them off and the 4 (if it falls) has landed. */
  function lightAndWait(root: HTMLElement, slam: boolean, reduce = false) {
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    act(() => void vi.advanceTimersByTime(offDelay(slam, reduce) + 1500));
    return root;
  }

  it("gets angry within a moment of the light coming on", () => {
    stubMotion(false);
    const { container } = render(<NotFoundScene />);
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    act(() => void vi.advanceTimersByTime(400));
    expect(container.querySelector(".nf-bobby")?.getAttribute("data-mood")).toBe("angry");
  });

  it("the first time only turns it off; the second time the last 4 falls and knocks the address and the button", () => {
    stubMotion(false);
    // jsdom lays nothing out: every box the same small square, so every letter is under the 4
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, right: 10, top: 0, bottom: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
    const { container } = render(<NotFoundScene />);
    const root = container.firstChild as HTMLElement;
    const four = () => container.querySelector<HTMLElement>('.nf-digit[data-digit="2"]')!;

    lightAndWait(root, false);
    expect(root.getAttribute("data-tilt")).toBe("false");
    expect(four().style.transform).toBe("");
    expect(container.querySelectorAll('.nf-letter[data-knocked="true"]')).toHaveLength(0);

    lightAndWait(root, true);
    expect(screen.getByRole("button", { name: "Interruptor de luz" }).getAttribute("aria-pressed")).toBe("false");
    expect(root.getAttribute("data-tilt")).toBe("true");
    expect(four().style.transform).toMatch(/rotate\(96deg\)/);
    expect(container.querySelectorAll('.nf-letter[data-knocked="true"]').length).toBeGreaterThan(0);
    // the message too, its whole text still there for screen readers
    expect(container.querySelectorAll('.nf-message .nf-letter[data-knocked="true"]').length).toBeGreaterThan(0);
    expect(container.querySelector(".nf-message .sr-only")?.textContent).toContain("não existe mais.");
    // the fallen 4 stays all but dark, the others steady between failures
    expect(Number(root.style.getPropertyValue("--l2"))).toBeLessThan(0.1);
    // crooked, the button is still the same link, by name
    expect(screen.getByRole("link", { name: "Voltar ao início" }).getAttribute("href")).toBe("/");

    // and it stays that way, even after another round
    lightAndWait(root, false);
    expect(root.getAttribute("data-tilt")).toBe("true");
    expect(four().style.transform).toMatch(/rotate\(96deg\)/);
  });

  it("with reduced motion, sets the end state at once, without the fall", () => {
    stubMotion(true);
    const { container } = render(<NotFoundScene />);
    const root = container.firstChild as HTMLElement;
    lightAndWait(root, false, true);
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    act(() => void vi.advanceTimersByTime(LIT_MS));
    expect(root.getAttribute("data-tilt")).toBe("true");
    expect(container.querySelector<HTMLElement>('.nf-digit[data-digit="2"]')!.style.transform).toMatch(/rotate\(96deg\)/);
  });

  it("ignores the switch while Bobby's hand is out, so the hand always comes back", () => {
    stubMotion(false);
    // jsdom has no Web Animations: a stub, so the hand and the fall take their real path
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    const { container } = render(<NotFoundScene />);
    const sw = screen.getByRole("button", { name: "Interruptor de luz" });
    const bobby = container.querySelector(".nf-bobby")!;
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(LIT_MS + 200));
    expect(bobby.getAttribute("data-away")).toBe("true");
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(1500));
    expect(bobby.getAttribute("data-away")).toBe("false");
    expect(sw.getAttribute("aria-pressed")).toBe("false");
  });

  it("ignores the switch while the 4 falls, so it always lands", () => {
    stubMotion(false);
    // jsdom has no Web Animations: a stub, so the hand and the fall take their real path
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    const { container } = render(<NotFoundScene />);
    const root = container.firstChild as HTMLElement;
    const sw = screen.getByRole("button", { name: "Interruptor de luz" });
    lightAndWait(root, false);
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(offDelay(true, false) + 300));
    // mid-fall
    fireEvent.click(sw);
    act(() => void vi.advanceTimersByTime(1500));
    expect(sw.getAttribute("aria-pressed")).toBe("false");
    expect(root.getAttribute("data-tilt")).toBe("true");
    expect(container.querySelector<HTMLElement>('.nf-digit[data-digit="2"]')!.style.transform).toMatch(/rotate\(96deg\)/);
  });

  it("lays the 4 on the new floor when the window changes while it falls", () => {
    stubMotion(false);
    Element.prototype.animate = vi.fn() as unknown as Element["animate"];
    let height = 800;
    const rect = (l: number, t: number, w: number, h: number) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t }) as DOMRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.classList.contains("nf-root")) return rect(0, 0, 1000, height);
      return this.classList.contains("nf-digit") ? rect(600, 100, 100, 140) : rect(0, 0, 10, 10);
    });
    const { container } = render(<NotFoundScene />);
    lightAndWait(container.firstChild as HTMLElement, false);
    fireEvent.click(screen.getByRole("button", { name: "Interruptor de luz" }));
    act(() => void vi.advanceTimersByTime(offDelay(true, false) + 300));
    height = 500;
    fireEvent(window, new Event("resize"));
    act(() => void vi.advanceTimersByTime(1500));
    const dy = Number(/, (-?\d+)px\)/.exec(container.querySelector<HTMLElement>('.nf-digit[data-digit="2"]')!.style.transform)?.[1]);
    expect(170 + dy).toBeLessThan(500);
    expect(170 + dy).toBeGreaterThan(300);
  });

  it("draws only the first letters of a long address loose, keeping the whole one for screen readers", () => {
    stubMotion(false);
    const long = "/" + "a".repeat(300);
    window.history.pushState({}, "", long);
    const { container } = render(<NotFoundScene />);
    // the host and the first LOOSE_LETTERS characters of the path
    expect(container.querySelectorAll(".nf-path .nf-letter")).toHaveLength("gus.poke.site".length + LOOSE_LETTERS);
    expect(container.querySelector(".nf-path .sr-only")?.textContent).toBe("gus.poke.site" + long);
    expect(container.querySelector(".nf-path [aria-hidden]")?.textContent).toBe("gus.poke.site" + long);
    window.history.pushState({}, "", "/projetos/antigo");
  });

  it("draws the veil at once, on opening and after a resize, so Bobby and his switch never flash", () => {
    stubMotion(false);
    // the canvas calls in order: whatever empties it must be followed by the veil before the frame ends
    const fills: string[] = [];
    const ctx = new Proxy({}, { get: (_, k) => (...a: unknown[]) => (k === "fillRect" && fills.push(a.join()), { addColorStop() {} }), set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "2d" ? ctx : null)) as never);
    let resized = () => {};
    vi.stubGlobal("ResizeObserver", class {
      constructor(cb: () => void) {
        resized = cb;
      }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<NotFoundScene />);
    expect(container.querySelector<HTMLElement>(".nf-dark")!.dataset.drawn).toBe("");
    expect(fills.length).toBeGreaterThan(0);
    fills.length = 0;
    // no frame goes by here
    resized();
    expect(fills.length).toBeGreaterThan(0);
  });

  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate;
  });
});
