import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setGamePhase } from "./game-open";
import { GameGate } from "./GameGate";

// the game's own file never arrives
vi.mock("next/dynamic", () => ({ default: () => () => null }));

const dark = () => document.querySelector(".game-blackout");

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  act(() => setGamePhase("idle"));
  vi.useRealTimers();
});

it("keeps the page dark while the game loads, and gives the light back if it never does", () => {
  render(<GameGate />);
  act(() => setGamePhase("armed"));
  expect(dark()).toBeNull();
  act(() => setGamePhase("breaking"));
  act(() => void vi.advanceTimersByTime(2000)); // already "open", still loading
  expect(dark()).not.toBeNull();
  act(() => void vi.advanceTimersByTime(10_000));
  expect(dark()).toBeNull();
});
