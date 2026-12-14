import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MORPHS } from "./MorphIcon";
import { MorphLink } from "./MorphLink";

describe("MorphLink", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("opens in a new tab and morphs ↗ into → while hovered", () => {
    render(
      <MorphLink href="https://example.com" morph="arrow" className="x">
        label
      </MorphLink>,
    );
    const link = screen.getByRole("link", { name: "label" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener");
    expect(link.lastElementChild?.tagName.toLowerCase()).toBe("svg");
    const d = () => link.querySelector("path")!.getAttribute("d");
    expect(d()).toBe(MORPHS.arrow.from);
    fireEvent.mouseEnter(link);
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(MORPHS.arrow.to);
    fireEvent.mouseLeave(link);
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(MORPHS.arrow.from);
  });

  it("puts the icon first when asked and keeps it out of the accessible name", () => {
    render(
      <MorphLink href="https://example.com" morph="code" iconFirst className="x">
        code
      </MorphLink>,
    );
    const svg = screen.getByRole("link", { name: "code" }).firstElementChild!;
    expect(svg.tagName.toLowerCase()).toBe("svg");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("a tap does not leave the icon stuck in its second shape", () => {
    render(
      <MorphLink href="https://example.com" morph="arrow" className="x">
        tap
      </MorphLink>,
    );
    const link = screen.getByRole("link", { name: "tap" });
    fireEvent.pointerEnter(link, { pointerType: "touch" });
    fireEvent.mouseEnter(link);
    act(() => vi.advanceTimersByTime(600));
    expect(link.querySelector("path")!.getAttribute("d")).toBe(MORPHS.arrow.from);
  });
});
