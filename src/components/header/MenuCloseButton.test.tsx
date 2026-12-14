import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU, MENU_CLOSE as CLOSE } from "@/components/ui/morph-icons";
import { MenuCloseButton } from "./MenuCloseButton";

const shape = (d: string) => d.replace(/-?\d*\.?\d+/g, "#");

describe("MenuCloseButton", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("≡ and × share the same commands, so the numbers can be interpolated", () => {
    expect(shape(MENU)).toBe(shape(CLOSE));
  });

  it("is born as ≡, turns into × and goes back to ≡ when the menu closes", () => {
    const onClose = vi.fn();
    const { rerender } = render(<MenuCloseButton open label="Fechar" onClose={onClose} />);
    const button = screen.getByRole("button", { name: "Fechar" });
    const d = () => button.querySelector("path")!.getAttribute("d");
    expect(d()).toBe(MENU);
    act(() => vi.advanceTimersByTime(100));
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(CLOSE);
    rerender(<MenuCloseButton open={false} label="Fechar" onClose={onClose} />);
    act(() => vi.advanceTimersByTime(400));
    expect(d()).toBe(MENU);
    button.click();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("jumps straight to × with reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<MenuCloseButton open label="Fechar" onClose={() => {}} />);
    act(() => vi.advanceTimersByTime(100));
    act(() => vi.advanceTimersByTime(20));
    expect(screen.getByRole("button").querySelector("path")!.getAttribute("d")).toBe(CLOSE);
  });
});
