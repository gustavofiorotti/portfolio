import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useEggRing } from "./EggRing";
import { EGG_GOAL } from "./feelings";

describe("useEggRing", () => {
  it("shows from the second click on, fills, and goes away after a pause", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEggRing());
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    act(() => result.current.count(1));
    expect(result.current.ring).toBeNull();
    act(() => result.current.count(2));
    wait(1000);
    act(() => result.current.count(3));
    wait(1000);
    expect(result.current.ring).toEqual({ n: 3 });
    wait(600);
    expect(result.current.ring?.leaving).toBe(true);
    wait(500);
    expect(result.current.ring).toBeNull();
    act(() => result.current.count(EGG_GOAL));
    wait(500);
    expect(result.current.ring).toBeNull();
    vi.useRealTimers();
  });
});
