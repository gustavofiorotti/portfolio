import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { choked } from "./phone";
import { COMEBACK_MS, useComeback } from "./use-comeback";

const leave = vi.fn();
const enter = vi.fn();
const setup = (onPhone = true) => renderHook(({ phone }) => useComeback({ onPhone: phone, leave, enter }), { initialProps: { phone: onPhone } });

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  leave.mockClear();
  enter.mockClear();
});
afterEach(() => void vi.useRealTimers());

describe("useComeback", () => {
  it("first makes him lighter, then takes him out and brings him back, and gives up only at the end", () => {
    const { result } = setup();
    act(() => result.current.onChoke());
    expect(result.current.light).toBe(true);
    expect(leave).not.toHaveBeenCalled();
    COMEBACK_MS.forEach((ms, i) => {
      act(() => result.current.onChoke());
      expect(leave).toHaveBeenCalledTimes(i + 1);
      act(() => void vi.advanceTimersByTime(ms));
      expect(enter).toHaveBeenCalledTimes(i + 1);
      expect(choked()).toBe(false);
    });
    act(() => result.current.onChoke());
    expect(choked()).toBe(true);
    act(() => void vi.advanceTimersByTime(60_000));
    expect(enter).toHaveBeenCalledTimes(COMEBACK_MS.length);
  });
  it("comes back from a lost context on phones; the desktop keeps the plain switch", () => {
    const { result } = setup();
    act(() => result.current.onLost());
    act(() => void vi.advanceTimersByTime(COMEBACK_MS[0]));
    expect(enter).toHaveBeenCalledOnce();
    const desktop = setup(false);
    act(() => desktop.result.current.onLost());
    act(() => void vi.advanceTimersByTime(60_000));
    expect(enter).toHaveBeenCalledOnce();
  });
  it("drops the comeback when the screen turns into a desktop", () => {
    const { result, rerender } = setup();
    act(() => result.current.onLost());
    rerender({ phone: false });
    act(() => void vi.advanceTimersByTime(60_000));
    expect(enter).not.toHaveBeenCalled();
  });
});
