import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const played: [string, number][] = [];
const muted: boolean[] = [];
vi.mock("./engine", () => ({ createEngine: () => ({ play: (n: string, a: number) => played.push([n, a]), mute: (on: boolean) => muted.push(on), hush: () => {} }) }));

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
    muted.length = 0;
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

  it("is one choice with the game: a change on either side is heard at once on the other", async () => {
    const s = await open();
    const game = await import("@/game/audio/muted");
    const stop = s.armSound();
    const { result } = renderHook(() => ({ site: s.useSound(), muted: game.useMuted() }));
    expect(result.current).toEqual({ site: false, muted: false }); // never chose: each has its own default
    act(() => s.setSound(true));
    await act(settle);
    expect(result.current).toEqual({ site: true, muted: false });

    act(() => game.setMuted(true)); // the M key of the game
    expect(result.current).toEqual({ site: false, muted: true });
    expect(muted.at(-1)).toBe(true);
    act(() => game.setMuted(false));
    expect(result.current).toEqual({ site: true, muted: false });
    expect(muted.at(-1)).toBe(false); // the site's audio is not left at zero

    act(() => s.setSound(false)); // the button of the header, after the game has already read it
    expect(game.isMuted()).toBe(true);
    expect(result.current).toEqual({ site: false, muted: true });
    stop();
  });

  it("is still one choice when the browser stores nothing", async () => {
    const s = await open();
    const game = await import("@/game/audio/muted");
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    game.setMuted(true);
    expect(s.soundOn()).toBe(false);
    s.setSound(true);
    expect(game.isMuted()).toBe(false);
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

  it("on by default only while the page that asks for it is open", async () => {
    const s = await open();
    s.armSound(true)();
    const stop = s.armSound();
    press();
    s.play("poke");
    await settle();
    expect([s.soundOn(), made, localStorage.getItem("game-muted")]).toEqual([false, 0, null]);
    stop();
  });

  it("with the storage blocked, the default gives way to the choice of this visit", async () => {
    const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const s = await open();
    const stop = s.armSound(true);
    expect(s.soundOn()).toBe(true);
    s.setSound(false);
    expect(s.soundOn()).toBe(false);
    stop();
    blocked.mockRestore();
  });

  it("obeys a mute made by the game on the same page", async () => {
    const s = await open();
    s.setSound(true);
    await settle();
    localStorage.setItem("game-muted", "1");
    s.play("switch");
    expect(played).toHaveLength(1);
  });

  describe("buttons", () => {
    const opened = async (html: string) => {
      const s = await open();
      const stop = s.armSound();
      s.setSound(true);
      await settle();
      played.length = 0;
    muted.length = 0;
      document.body.innerHTML = html;
      const hit = async (event: Event = new MouseEvent("click", { bubbles: true, cancelable: true })) => {
        (document.querySelector("i") ?? document.body.firstElementChild!).dispatchEvent(event);
        await settle();
        const heard = played.map(([name]) => name);
        played.length = 0;
    muted.length = 0;
        return heard;
      };
      return { s, stop, hit };
    };
    afterEach(() => (document.body.innerHTML = ""));

    it.each(["<button><i></i></button>", '<a href="#x"><i></i></a>', '<div role="option"><i></i></div>'])("%s clicks", async (html) => {
      const { stop, hit } = await opened(html);
      expect(await hit()).toEqual(["tick"]);
      stop();
      expect(await hit()).toEqual([]);
    });

    it("Enter on an item of the ⌘K menu clicks too", async () => {
      const { stop, hit } = await opened('<div role="option"></div>');
      expect(await hit(new Event("cmdk-item-select"))).toEqual(["tick"]);
      stop();
    });

    it("the button's own sound takes the place of the click", async () => {
      const { s, stop, hit } = await opened("<button></button>");
      document.querySelector("button")!.onclick = () => s.play("paper");
      expect(await hit()).toEqual(["paper"]);
      stop();
    });

    it.each(["<p><i></i></p>", '<button class="mascot-switch"><i></i></button>', '<div class="game"><button><i></i></button></div>', '<button class="game-ask"><i></i></button>'])("%s does not click", async (html) => {
      const { stop, hit } = await opened(html);
      expect(await hit()).toEqual([]);
      stop();
    });
  });

  it("what goes on by itself stops when nobody has moved for a while", async () => {
    const s = await open();
    const stop = s.armSound();
    s.setSound(true);
    await settle();
    played.length = 0;
    muted.length = 0;
    const now = vi.spyOn(performance, "now").mockReturnValue(performance.now() + 60_000);
    s.ambient("snore");
    now.mockReturnValue(performance.now() + 60_000);
    s.ambient("snore");
    expect(played).toEqual([["snore", 1]]);
    window.dispatchEvent(new Event("pointermove"));
    s.ambient("snore");
    expect(played).toHaveLength(2);
    now.mockRestore();
    stop();
  });
});
