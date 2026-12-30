import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LitParagraph, LitText } from "./LitText";
import { DIM, litProgress, wordOpacity } from "./lit-words";

const TEXT = "one two three four five six seven eight nine ten";
let top = 0;
const setup = (reduce = false) => {
  vi.stubGlobal("matchMedia", () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }));
  const { container } = render(
    <LitText>
      <LitParagraph text={TEXT} />
    </LitText>,
  );
  return [...container.querySelectorAll<HTMLElement>("[data-word]")];
};
const scrollTo = (y: number) => {
  top = y;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20);
  });
};
const levels = (words: HTMLElement[]) => words.map((w) => Number(w.style.opacity));

describe("text lit by the scroll", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("innerHeight", 800);
    top = 800;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ top, bottom: top + 400, height: 400 }) as DOMRect);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("lights word by word, in order, and dims again on the way back", () => {
    const words = setup();
    expect(levels(words).every((o) => o === DIM)).toBe(true);
    act(() => void window.dispatchEvent(new Event("wheel"))); // from here on the scroll is the visitor's
    scrollTo(376);
    const half = levels(words);
    expect(half[0]).toBe(1);
    expect(half.at(-1)).toBe(DIM);
    expect([...half].sort((a, b) => b - a)).toEqual(half);
    scrollTo(100);
    expect(levels(words).every((o) => o === 1)).toBe(true);
    scrollTo(800);
    expect(levels(words).every((o) => o === DIM)).toBe(true);
  });

  it("is all lit for who arrives with it on the screen, until it leaves by the bottom", () => {
    top = 600;
    const words = setup();
    expect(levels(words).every((o) => o === 1)).toBe(true);
    act(() => void window.dispatchEvent(new Event("wheel")));
    scrollTo(700);
    expect(levels(words).every((o) => o === 1)).toBe(true);
    scrollTo(800);
    scrollTo(600);
    expect(levels(words).at(-1)).toBe(DIM);
  });

  it("is all lit with reduced motion", () => {
    expect(setup(true).every((w) => w.style.opacity === "")).toBe(true);
  });

  it("gives screen readers the whole sentence once", () => {
    setup();
    expect(screen.getByText(TEXT).className).toContain("sr-only");
    expect(document.querySelector("[data-word]")?.closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("is all lit where the header's link lands, when the text fits the screen", () => {
    expect(wordOpacity(litProgress(176, 457, 800), 40, 41)).toBe(1);
  });

  it("on a phone the last line is lit well before the middle of the screen", () => {
    // text 700 px tall on a 390 × 844 screen, its bottom at 80% of the height
    const top = 844 * 0.8 - 700;
    expect(wordOpacity(litProgress(top, 700, 844, 390), 79, 80)).toBe(1);
    expect(wordOpacity(litProgress(top, 700, 844, 1440), 79, 80)).toBe(DIM);
  });

  it("taller than the screen, it lights with the reading line, never ahead of it", () => {
    // the last word is still below the line: waiting
    expect(wordOpacity(litProgress(0, 1000, 700), 40, 41)).toBe(DIM);
    expect(wordOpacity(litProgress(504 - 1000, 1000, 700), 40, 41)).toBe(1);
  });
});
