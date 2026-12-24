import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useGame, type GameStatus } from "./useGame";

// jsdom has no WebGL. He lands half a second into the fall
let first = -1;
vi.mock("../render", () => ({
  createRenderer: () => ({
    draw() {}, resize() {}, dispose() {}, locate: () => ({ x: 0, y: 0, size: 1 }),
    arrive: (_: unknown, s: number) => {
      if (first < 0) first = s;
      return { x: 0, y: 0, size: 1, landed: s - first > 0.5 };
    },
  }),
}));

let hidden = false;
const hide = (on: boolean) => {
  hidden = on;
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  first = -1;
  hidden = false;
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const playing = async () => {
  const canvas = { current: document.createElement("canvas") };
  const seen: GameStatus[] = [];
  const nothing = () => {};
  const { result } = renderHook(() =>
    useGame(canvas, { dark: false, checkpoint: 0, from: null, light: null, running: true, ready: true, onPlace: nothing, onMove: nothing, onLand: nothing, onFail: nothing, onHome: nothing, onStatus: (s) => seen.push(s) }));
  await waitFor(() => expect(seen.length).toBeGreaterThan(0));
  const now = () => seen[seen.length - 1];
  const reaches = (leaving: GameStatus["leaving"]) => waitFor(() => expect(now().leaving).toBe(leaving), { timeout: 4000 });
  return { canvas: canvas.current, controls: result.current.controls, seen, now, reaches };
};

it("leaving the tab pauses the game", async () => {
  const { now } = await playing();
  act(() => hide(true));
  await waitFor(() => expect(now().paused).toBe(true));
});

it.each(["closing", "entering"] as const)("leaving the tab, or losing the picture, while it starts again (%s) does not stop it for good", async (stage) => {
  const { canvas, controls, seen, now, reaches } = await playing();
  act(() => controls.current!.again());
  await reaches(stage);
  act(() => {
    hide(true);
    canvas.dispatchEvent(new Event("webglcontextlost"));
    // back in the tab only after the picture: nothing else would let it go on
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    hide(false);
  });
  await reaches(null);
  expect(now().paused).toBe(false);
  expect(seen.some((s) => s.paused)).toBe(false);
});
