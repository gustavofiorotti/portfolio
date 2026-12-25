import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView, LevelData } from "../core/types";
import { createAsides } from "./asides";
import * as music from "./music";
import type { Stage } from "./synth";

vi.mock("./music", () => ({ call: vi.fn(), TUNE: Array(16).fill(74) }));
vi.mock("./voices", () => ({ sigh: vi.fn(), hum: vi.fn() }));
vi.mock("./synth", async (original) => ({ ...(await original<typeof import("./synth")>()), spot: vi.fn(() => ({})) }));

const level = { tokens: [{ id: "t", x: 0, y: 0 }], bobby: { x: 500, y: 0 } } as unknown as LevelData;
const stage = { ctx: { currentTime: 0 } } as Stage;
const at = (x: number, taken = false) =>
  ({ gufi: { x, y: 0, vx: 0, grounded: true }, tokens: [{ id: "t", taken }], bobby: { mood: "sad" } }) as unknown as GameView;

/** Stands at `x` for a minute; how many times the token called. */
function wait(asides: ReturnType<typeof createAsides>, from: number, x: number, taken = false) {
  vi.mocked(music.call).mockClear();
  for (let t = from; t < from + 60; t += 0.1) asides(at(x, taken), t, 1);
  return vi.mocked(music.call).mock.calls.length;
}

describe("a hidden token", () => {
  let asides: ReturnType<typeof createAsides>;
  beforeEach(() => { asides = createAsides(stage, level); });

  it("is not heard from far away, nor once it was taken", () => {
    expect(wait(asides, 0, 16)).toBe(0);
    expect(wait(asides, 60, 3, true)).toBe(0);
  });

  it("calls three times and gives up, until he comes closer or goes away and returns", () => {
    expect(wait(asides, 0, 12)).toBe(3);
    expect(wait(asides, 60, 11)).toBe(0);
    expect(wait(asides, 120, 7)).toBe(3);
    expect(wait(asides, 180, 40)).toBe(0);
    expect(wait(asides, 240, 12)).toBe(3);
  });
});
