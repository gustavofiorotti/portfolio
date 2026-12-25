import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";

const played: string[] = [];
vi.mock("@/lib/sound/engine", () => ({ createEngine: () => ({ play: (n: string) => played.push(n), mute: () => {}, hush: () => {} }) }));

class FakeContext {
  state = "suspended";
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
}

const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));
/** The audio belongs to the page: each test opens a new one. */
const open = async () => {
  vi.resetModules();
  const { SoundButton } = await import("./SoundButton");
  render(<SoundButton text={pt.notFound} />);
  await settle();
  const button = screen.getByRole("button", { name: "Sons" });
  return {
    shown: () => button.getAttribute("aria-pressed"),
    offers: () => button.title,
    // the audio wakes between the press and the click, as in a browser
    press: async () => {
      fireEvent.pointerDown(button);
      await settle();
      fireEvent.click(button);
      await settle();
    },
  };
};

describe("the 404's sound button shows what is heard", () => {
  beforeEach(() => {
    localStorage.clear();
    played.length = 0;
    vi.stubGlobal("AudioContext", FakeContext);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(["pointerDown", "keyDown"] as const)("new visitor: on from the first %s, and nothing is stored until the button is used", async (gesture) => {
    const { shown, offers, press } = await open();
    expect([shown(), offers()]).toEqual(["false", "Ligar os sons"]);
    fireEvent[gesture](document.body);
    await settle();
    fireEvent.click(document.body);
    await settle();
    expect([shown(), offers()]).toEqual(["true", "Desligar os sons"]);
    expect(localStorage.getItem("game-muted")).toBeNull();
    await press();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["false", "1"]);
  });

  it("new visitor whose first click is on the button: it turns on", async () => {
    const { shown, press } = await open();
    await press();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["true", "0"]);
  });

  it("who chose to mute stays muted, whatever the gesture", async () => {
    localStorage.setItem("game-muted", "1");
    const { shown } = await open();
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    await settle();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["false", "1"]);
  });

  it("sounds chosen on an earlier visit: off until the first click anywhere", async () => {
    localStorage.setItem("game-muted", "0");
    const { shown, press } = await open();
    expect(shown()).toBe("false");
    fireEvent.pointerDown(document.body);
    await settle();
    expect(shown()).toBe("true");
    fireEvent.click(document.body);
    await settle();
    await press();
    expect(shown()).toBe("false");
  });

  it("and when that first click is on the button, it turns on instead of muting", async () => {
    localStorage.setItem("game-muted", "0");
    const { shown, press } = await open();
    await press();
    expect(shown()).toBe("true");
    expect(played).toEqual(["on"]);
    expect(localStorage.getItem("game-muted")).toBe("0");
    await press();
    expect(shown()).toBe("false");
  });

  it.each([
    ["no AudioContext", undefined],
    ["an audio that never wakes", class { state = "suspended"; resume = () => new Promise(() => {}); suspend = async () => {}; }],
  ])("with %s, sounds chosen before can still be turned off", async (_, context) => {
    vi.stubGlobal("AudioContext", context);
    localStorage.setItem("game-muted", "0");
    const { shown, press } = await open();
    await press();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["false", "0"]);
    await press();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["false", "1"]);
    await press();
    expect(localStorage.getItem("game-muted")).toBe("0");
  });

  it("a finger that only scrolled does not count as the attempt: the button still turns on", async () => {
    let allowed = false;
    vi.stubGlobal("AudioContext", class extends FakeContext { resume() { return allowed ? super.resume() : new Promise<void>(() => {}); } });
    localStorage.setItem("game-muted", "0");
    const { shown, press } = await open();
    fireEvent.pointerDown(document.body);
    await settle();
    allowed = true;
    await press();
    expect([shown(), localStorage.getItem("game-muted")]).toEqual(["true", "0"]);
  });
});
