import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setGamePhase } from "./game-open";
import { GameGate } from "./GameGate";

// stands in for the game's own file: null while it has not arrived
let game: () => null = () => null;
let arrived = false;
vi.mock("./game-open", async (original) => ({ ...(await original<object>()), fetchGame: () => {}, gameArrived: () => arrived }));
vi.mock("next/dynamic", () => ({ default: () => () => game() }));

const dark = () => document.querySelector(".game-blackout");

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  game = () => null;
  arrived = false;
  act(() => setGamePhase("idle"));
  vi.useRealTimers();
});

it("keeps the page dark while the game loads, and gives the light back if it never does", () => {
  render(<GameGate />);
  act(() => setGamePhase("armed"));
  expect(dark()).toBeNull();
  act(() => setGamePhase("breaking"));
  act(() => void vi.advanceTimersByTime(5000)); // already "open", still loading
  expect(dark()).not.toBeNull();
  act(() => void vi.advanceTimersByTime(10_000));
  expect(dark()).toBeNull();
});

it("waits longer for a slow phone that already has the game, though not forever", () => {
  arrived = true;
  render(<GameGate />);
  act(() => setGamePhase("open"));
  act(() => void vi.advanceTimersByTime(40_000));
  expect(dark()).not.toBeNull();
  act(() => void vi.advanceTimersByTime(6_000));
  expect(dark()).toBeNull();
});

it("a game that cannot start leaves the page standing", () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  game = () => { throw new Error("no WebGL"); };
  const { getByText } = render(<><p>home</p><GameGate /></>);
  act(() => setGamePhase("open"));
  expect(getByText("home")).not.toBeNull();
  expect(dark()).toBeNull();
  // and it can be tried again
  game = () => null;
  act(() => setGamePhase("breaking"));
  act(() => void vi.advanceTimersByTime(4500));
  expect(dark()).not.toBeNull();
  quiet.mockRestore();
});
