import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ARMED_MAX_MS, breakLight, setGamePhase, useGamePhase, whenTouched } from "./game-open";

describe("the light", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    act(() => setGamePhase("idle"));
    vi.useRealTimers();
  });

  it("is an ordinary press while he is not furious", () => {
    expect(breakLight()).toBe(false);
  });

  it("breaks once when he is, and no later press flips the theme", () => {
    const { result } = renderHook(useGamePhase);
    act(() => setGamePhase("armed"));
    act(() => expect(breakLight()).toBe(true));
    expect(result.current).toBe("breaking");
    expect(breakLight()).toBe(true);
  });

  it("breaks by itself if he never gets there", () => {
    const { result } = renderHook(useGamePhase);
    act(() => setGamePhase("armed"));
    act(() => void vi.advanceTimersByTime(ARMED_MAX_MS));
    expect(result.current).toBe("breaking");
  });
});

it("waits for one touch, and for none once nobody is waiting any more", () => {
  const then = vi.fn();
  whenTouched(then)();
  window.dispatchEvent(new Event("click"));
  expect(then).not.toHaveBeenCalled();
  whenTouched(then);
  window.dispatchEvent(new Event("click"));
  window.dispatchEvent(new Event("keyup"));
  expect(then).toHaveBeenCalledTimes(1);
});
