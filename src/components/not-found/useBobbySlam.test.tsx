import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANGRY_MS, offDelay } from "./bobby-slam";
import { CATCH_MS } from "./light-catch";
import { useBobbySlam } from "./useBobbySlam";
import { play } from "@/lib/sound";

vi.mock("@/lib/sound", () => ({ play: vi.fn() }));

const none = { current: null };
const setup = (catchMs: number) =>
  renderHook(() =>
    useBobbySlam({ root: none, switchBox: none, hand: none, four: none, home: none, avoid: { current: () => [] } }, { reduce: false, setDark: () => {}, lightUp: () => catchMs }),
  ).result;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("Bobby waits for the bulb to catch", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("is only startled once the room lights up, and gives it its full time lit", () => {
    const bobby = setup(CATCH_MS);
    act(() => bobby.current.press());
    wait(CATCH_MS - 10);
    expect(bobby.current.mood).toBe("calm");
    wait(20);
    expect(bobby.current.mood).toBe("shock");
    wait(ANGRY_MS);
    expect(bobby.current.mood).toBe("angry");
    wait(offDelay(false, false) - ANGRY_MS - 50);
    expect(bobby.current.lit).toBe(true);
    wait(100);
    expect(bobby.current.lit).toBe(false);
  });

  it("let go half way through the catch, he waits only for the rest; long after, not at all", () => {
    const bobby = setup(CATCH_MS);
    act(() => bobby.current.press(true));
    wait(CATCH_MS / 2);
    act(() => bobby.current.release());
    expect(bobby.current.mood).toBe("calm");
    wait(CATCH_MS / 2 + 10);
    expect(bobby.current.mood).toBe("shock");

    const held = setup(CATCH_MS);
    act(() => held.current.press(true));
    wait(5000);
    act(() => held.current.release());
    expect(held.current.mood).toBe("shock");
  });

  it("turned off during the catch, nothing of it comes later", () => {
    const bobby = setup(CATCH_MS);
    act(() => bobby.current.press());
    wait(400);
    act(() => bobby.current.press());
    wait(6000);
    expect(bobby.current.lit).toBe(false);
    expect(bobby.current.mood).toBe("calm");
  });
});

describe("Bobby complains about the light", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(play).mockClear();
  });
  afterEach(() => void vi.useRealTimers());
  const complaints = () => vi.mocked(play).mock.calls.filter(([name]) => name === "complain").map(([, level]) => level);

  it("when he turns angry, louder the second time", () => {
    const bobby = setup(0);
    act(() => bobby.current.press());
    wait(ANGRY_MS - 10);
    expect(complaints()).toEqual([]);
    wait(20);
    expect(complaints()).toEqual([1]);
    wait(8000);
    act(() => bobby.current.press());
    wait(ANGRY_MS + 10);
    expect(complaints()).toEqual([1, 2]);
  });

  it("not if the visitor turns it off first", () => {
    const bobby = setup(0);
    act(() => bobby.current.press());
    wait(ANGRY_MS / 2);
    act(() => bobby.current.press());
    wait(5000);
    expect(complaints()).toEqual([]);
  });
});
