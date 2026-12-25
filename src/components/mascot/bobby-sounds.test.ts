import { beforeEach, describe, expect, it, vi } from "vitest";
import { play } from "@/lib/sound";
import { createHeard, pokeSounds, throwSounds } from "./bobby-sounds";
import { EGG_GOAL } from "./feelings";
import { createThrow, move, press, release, step } from "./throw";

vi.mock("@/lib/sound", () => ({ play: vi.fn() }));
const names = () => vi.mocked(play).mock.calls.map(([name]) => name);
const BOUNDS = { left: -8, right: 1, floor: -3 };

/** Runs the real physics for `s` seconds, as the scene does. */
function run(th: ReturnType<typeof createThrow>, heard: ReturnType<typeof createHeard>, from: number, s: number) {
  for (let t = from; t < from + s; t += 1 / 60) {
    step(th, 1 / 60, t, BOUNDS);
    throwSounds(heard, th, t);
    th.impact = 0;
  }
}

describe("Bobby's sounds", () => {
  beforeEach(() => vi.mocked(play).mockClear());

  it("thrown: the air, then the hits, then his steps home, and silence once there", () => {
    const th = createThrow();
    const heard = createHeard();
    press(th, 0, 0, 0);
    for (let i = 1; i <= 10; i++) {
      move(th, -i * 0.3, i * 0.2, i / 60);
      run(th, heard, i / 60, 1 / 60);
    }
    release(th, 0.2);
    run(th, heard, 0.2, 8);
    const heardNames = names();
    expect(th.mode).toBe("home");
    expect(heardNames[0]).toBe("throw");
    expect(heardNames.filter((n) => n === "throw")).toHaveLength(1);
    expect(heardNames.filter((n) => n === "woohoo")).toHaveLength(1);
    expect(heardNames.indexOf("thud")).toBeGreaterThan(0);
    expect(heardNames.indexOf("step")).toBeGreaterThan(heardNames.lastIndexOf("thud"));
    vi.mocked(play).mockClear();
    run(th, heard, 9, 2);
    expect(names()).toEqual([]);
  });

  it("put down gently, he does not shout", () => {
    const th = createThrow();
    const heard = createHeard();
    press(th, 0, 0, 0);
    for (let i = 1; i <= 10; i++) {
      move(th, -i * 0.06, 0, i / 60);
      run(th, heard, i / 60, 1 / 60);
    }
    release(th, 0.2);
    run(th, heard, 0.2, 1);
    expect(names()).not.toContain("woohoo");
  });

  it("the last clicks before the secret get tenser, and on the last one he blows up", () => {
    pokeSounds(1, 1);
    pokeSounds(4, EGG_GOAL * 0.6);
    expect(names()).toEqual(["poke", "poke"]);
    vi.mocked(play).mockClear();
    pokeSounds(4, EGG_GOAL - 2);
    pokeSounds(4, EGG_GOAL - 1);
    pokeSounds(4, EGG_GOAL);
    pokeSounds(4, EGG_GOAL + 1);
    expect(names()).toEqual(["poke", "charge", "poke", "charge", "complain", "poke"]);
    const [a, b] = vi.mocked(play).mock.calls.filter(([n]) => n === "charge").map(([, k]) => k!);
    expect(b).toBeGreaterThan(a);
  });
});
