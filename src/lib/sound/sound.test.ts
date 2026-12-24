import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const played: [string, number][] = [];
vi.mock("./engine", () => ({ createEngine: () => ({ play: (n: string, a: number) => played.push([n, a]), mute: () => {} }) }));

let made = 0;
class FakeContext {
  state = "suspended";
  constructor() {
    made += 1;
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
}

/** The module keeps the audio of the page: each test opens a new page. */
const open = async () => (vi.resetModules(), await import("./index"));
const press = () => window.dispatchEvent(new Event("pointerdown"));
const settle = () => new Promise((r) => setTimeout(r, 30));

describe("site sounds", () => {
  beforeEach(() => {
    localStorage.clear();
    played.length = 0;
    made = 0;
    vi.stubGlobal("AudioContext", FakeContext);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts silent: nothing plays and no audio is made, whatever the visitor does", async () => {
    const s = await open();
    const stop = s.armSound();
    press();
    s.play("switch");
    await settle();
    expect(s.soundOn()).toBe(false);
    expect(made).toBe(0);
    expect(played).toEqual([]);
    stop();
  });

  it("turned on, answers with a sound and remembers it in the game's own key", async () => {
    const s = await open();
    s.setSound(true);
    await settle();
    expect(played).toEqual([["on", 1]]);
    expect(localStorage.getItem("game-muted")).toBe("0");
    s.setSound(false);
    s.play("poke", 2);
    await settle();
    expect(played).toHaveLength(1);
    expect(localStorage.getItem("game-muted")).toBe("1");
  });

  it("back with the sounds on, waits for the first gesture", async () => {
    localStorage.setItem("game-muted", "0");
    const s = await open();
    const stop = s.armSound();
    s.play("yawn");
    expect(made).toBe(0);
    press();
    s.play("poke", 3);
    await settle();
    expect(played).toEqual([["poke", 3]]);
    stop();
  });

  it("obeys a mute made by the game on the same page", async () => {
    const s = await open();
    s.setSound(true);
    await settle();
    localStorage.setItem("game-muted", "1");
    s.play("switch");
    expect(played).toHaveLength(1);
  });
});
