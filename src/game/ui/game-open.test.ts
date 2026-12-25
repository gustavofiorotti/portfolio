import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ARMED_MAX_MS, askedFor, asksOpening, breakLight, needsTouch, setGamePhase, useGamePhase, whenTouched } from "./game-open";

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

describe("the address", () => {
  const ask = (search: string) => {
    history.replaceState(null, "", `/${search}`);
    return [askedFor(), asksOpening(), needsTouch()];
  };
  beforeEach(() => void vi.stubGlobal("navigator", { userActivation: { hasBeenActive: false } }));
  afterEach(() => {
    history.replaceState(null, "", "/");
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("opens the game locally and in the preview", () => {
    vi.stubEnv("BOBBY_METER", "1");
    expect(ask("")).toEqual([null, false, false]);
    expect(ask("?jogo")).toEqual(["", false, false]);
    expect(ask("?jogo=12")).toEqual(["12", false, false]);
    expect(ask("?jogo=abertura")).toEqual(["abertura", true, true]);
  });

  it("does nothing in production", () => {
    vi.stubEnv("BOBBY_METER", "");
    for (const search of ["?jogo", "?jogo=12", "?jogo=abertura"]) expect(ask(search)).toEqual([null, false, false]);
  });
});
