import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ambient, hush } from "@/lib/sound";
import { ASLEEP_MS, BREATH_MS, useSnore } from "./useSnore";

vi.mock("@/lib/sound", () => ({ ambient: vi.fn(), hush: vi.fn() }));
const snores = () => vi.mocked(ambient).mock.calls.length;

describe("Bobby asleep on the 404", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(ambient).mockClear();
    vi.mocked(hush).mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("snores once it has been dark for a while, breath after breath", () => {
    renderHook(() => useSnore(false));
    vi.advanceTimersByTime(ASLEEP_MS - 1);
    expect(snores()).toBe(0);
    vi.advanceTimersByTime(1 + BREATH_MS * 2);
    expect(snores()).toBe(3);
  });

  it("the flashlight wakes him, and he needs the dark again to fall asleep", () => {
    const { result } = renderHook(() => useSnore(false));
    vi.advanceTimersByTime(ASLEEP_MS);
    result.current(true);
    expect(hush).toHaveBeenLastCalledWith("snore");
    vi.advanceTimersByTime(ASLEEP_MS * 3);
    expect(snores()).toBe(1);
    result.current(false);
    vi.advanceTimersByTime(ASLEEP_MS);
    expect(snores()).toBe(2);
  });

  it("the room's light wakes him, and leaving the page ends it", () => {
    const { rerender, unmount } = renderHook(({ lit }) => useSnore(lit), { initialProps: { lit: false } });
    vi.advanceTimersByTime(ASLEEP_MS);
    rerender({ lit: true });
    vi.advanceTimersByTime(ASLEEP_MS * 3);
    expect(snores()).toBe(1);
    rerender({ lit: false });
    unmount();
    vi.advanceTimersByTime(ASLEEP_MS * 3);
    expect(snores()).toBe(1);
  });
});
