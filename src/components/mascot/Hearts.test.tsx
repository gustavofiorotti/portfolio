import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEART_LIFE_MS } from "./heart-burst";
import { useHearts } from "./Hearts";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useHearts", () => {
  it("drops a burst once its hearts are gone", () => {
    const { result } = renderHook(() => useHearts());
    act(() => result.current.add());
    expect(result.current.bursts).toHaveLength(1);
    act(() => vi.advanceTimersByTime(HEART_LIFE_MS + 400));
    expect(result.current.bursts).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears pending timers on unmount", () => {
    const { result, unmount } = renderHook(() => useHearts());
    act(() => {
      result.current.add();
      result.current.add();
    });
    expect(vi.getTimerCount()).toBe(2);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
