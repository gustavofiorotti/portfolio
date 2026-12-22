import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastHost, showToast } from "./Toast";
import { aboveGufi } from "./toast-place";

describe("aboveGufi", () => {
  it("sits between the credits and his fur, on desktop and phones", () => {
    expect(aboveGufi({ top: 500, width: 836 }, 1280, 800)).toBeCloseTo(500 + 69.1 - 60, 0);
    const phone = aboveGufi({ top: 600, width: 411 }, 390, 844)!;
    expect(phone + 40).toBeLessThan(600 + 411 * 0.0827);
  });
  it("is null while his face is off screen", () => {
    expect(aboveGufi({ top: 790, width: 836 }, 1280, 800)).toBeNull();
    expect(aboveGufi({ top: -200, width: 836 }, 1280, 800)).toBeNull();
  });
});

describe("ToastHost", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    document.querySelector(".gufi-stage")?.remove();
    vi.useRealTimers();
  });

  it("stays at the bottom of the screen without Gufi, for 1.9 s", () => {
    render(<ToastHost />);
    act(() => showToast("Link copiado"));
    expect(screen.getByRole("status").className).toContain("fixed");
    expect(screen.getByText("Link copiado")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1900));
    expect(screen.queryByText("Link copiado")).toBeNull();
  });

  it("goes above Gufi while he is on screen, for as long as he is happy", () => {
    const stage = document.createElement("div");
    stage.className = "gufi-stage";
    stage.getBoundingClientRect = () => ({ top: 400, width: 836 }) as DOMRect;
    document.body.append(stage);
    render(<ToastHost />);
    act(() => showToast("E-mail copiado"));
    const host = screen.getByRole("status");
    expect(host.className).toContain("absolute");
    expect(parseFloat(host.style.top)).toBeCloseTo(400 + 69.1 - Math.max(48, innerWidth * 0.05) + 4, 0);
    act(() => vi.advanceTimersByTime(2300));
    expect(screen.getByText("E-mail copiado")).toBeTruthy();
    act(() => vi.advanceTimersByTime(100));
    expect(screen.queryByText("E-mail copiado")).toBeNull();
  });
});
