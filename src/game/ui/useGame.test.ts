import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { JOURNEY } from "../levels/journey";
import { MOVED, readProgress, writeProgress } from "./progress";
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
  localStorage.clear();
  vi.restoreAllMocks();
});

const playing = async (dark = false) => {
  const canvas = { current: document.createElement("canvas") };
  const seen: GameStatus[] = [];
  const nothing = () => {};
  const { result } = renderHook(() =>
    useGame(canvas, { dark, checkpoint: 0, from: null, light: null, running: true, ready: true, onPlace: nothing, onMove: nothing, onLand: nothing, onFail: nothing, onHome: nothing, onStatus: (s) => seen.push(s) }));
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

it("the keys are shown right after the landing, long before all the light is back", async () => {
  const { now, seen } = await playing(true);
  expect(seen[0].hints).toEqual([]);
  await waitFor(() => expect(now()).toMatchObject({ hints: ["left", "right"], lit: true }), { timeout: 1600 });
});

it("Bobby calls once after the landing: he can walk meanwhile, and going back does not bring it again", async () => {
  const { controls, seen, now } = await playing(true);
  await waitFor(() => expect(now().calling).toBe(true), { timeout: 3000 });
  act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowRight" })));
  await waitFor(() => expect(now().moved).toBe(true), { timeout: 2000 });
  expect(now().calling).toBe(true);
  act(() => controls.current!.back());
  await waitFor(() => expect(now().calling).toBe(false));
  const before = seen.length;
  await new Promise((r) => setTimeout(r, 1500));
  expect(seen.slice(before).some((s) => s.calling)).toBe(false);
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

// the places of the version before, and the number of the screen each one was
it.each([["gust-up", 39], ["gust-box", 51], ["past-heave", 52], ["ducts", 57], ["columns", 58], ["lift", 59], ["lift-sent", 60], ["breath", 61], ["past-ducts", 62], ["gust-last", 65], ["past-gusts", 66]])(
  "who had stopped at %s, which is gone, goes on from screen %i with what they had found", async (checkpoint, screen) => {
    writeProgress({ checkpoint, circuits: [], tokens: ["t-breath", "t-past-stop"] });
    const { controls, now } = await playing();
    act(() => controls.current!.resume());
    await waitFor(() => expect(now()).toMatchObject({ checkpoint: screen, tokens: 2 }));
  });

it("every place that moved is gone, and what stands for it exists", () => {
  for (const [moved, all] of [[MOVED.checkpoints, JOURNEY.checkpoints], [MOVED.tokens, JOURNEY.tokens]] as const) {
    const ids = all.map((c) => c.id);
    for (const [was, is] of Object.entries(moved)) expect([was, ids.includes(was), ids.includes(is)]).toEqual([was, false, true]);
  }
  writeProgress({ checkpoint: "dark-1", circuits: [], tokens: [] });
  expect(readProgress()!.checkpoint).toBe("dark-1");
});
