import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RING_FROM, useEggRing } from "./EggRing";
import { EGG_GOAL } from "./feelings";

describe("useEggRing", () => {
  it("is a secret for more than half of the way, then shows, fills, and goes away after a pause", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEggRing());
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    act(() => result.current.count(1));
    act(() => result.current.count(RING_FROM - 1));
    expect(result.current.ring).toBeNull();
    act(() => result.current.count(RING_FROM));
    wait(1000);
    act(() => result.current.count(RING_FROM + 1));
    wait(1000);
    expect(result.current.ring).toEqual({ n: RING_FROM + 1 });
    wait(600);
    expect(result.current.ring?.leaving).toBe(true);
    wait(500);
    expect(result.current.ring).toBeNull();
    act(() => result.current.count(EGG_GOAL));
    wait(500);
    expect(result.current.ring).toBeNull();
    expect(RING_FROM).toBeGreaterThan(EGG_GOAL / 2);
    vi.useRealTimers();
  });

  it("counts as clicking from the first click until the count is lost", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEggRing());
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    expect(result.current.clicking).toBe(false);
    act(() => result.current.count(1));
    wait(1400);
    act(() => result.current.count(2));
    wait(1400);
    expect(result.current.clicking).toBe(true);
    wait(600);
    expect(result.current.clicking).toBe(false);
    vi.useRealTimers();
  });
});
