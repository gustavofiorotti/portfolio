import { act, cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";

// every render of the (lazy) 3D scene, with the props the stage gave it
const sceneProps = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("next/dynamic", () => ({
  default: () =>
    function SceneStub(props: Record<string, unknown>) {
      sceneProps.push(props);
      return null;
    },
}));
vi.mock("./webgl", () => ({ hasWebGL: () => true }));

import { setGamePhase } from "@/game/ui/game-open";
import { MascotStage } from "./MascotStage";

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  sceneProps.length = 0;
  // a desktop with motion allowed: the 3D Bobby comes in
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("min-width"), addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("requestIdleCallback", (run: () => void) => (run(), 1));
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});
afterEach(() => {
  vi.unstubAllGlobals();
  setVisibility("visible");
});

describe("MascotStage", () => {
  // R3F resets its clock to 0 on every frameloop change. Pausing the scene with the tab hidden
  // (frameloop "never", then back) left every scene-clock deadline in the future: back on the tab,
  // Bobby stood at the switch instead of following the scroll and took no press (13/12)
  it("never pauses the scene's frame loop when the tab is hidden and shown again", async () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <MascotStage />
      </NextIntlClientProvider>,
    );
    await act(async () => {});
    expect(sceneProps.length).toBeGreaterThan(0); // the scene is up

    act(() => setVisibility("hidden"));
    act(() => setVisibility("visible"));

    for (const props of sceneProps) expect(props).not.toHaveProperty("running");
  });

  describe("once he is on the screen", () => {
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    const egg = () => "bobbyEgg" in document.documentElement.dataset;
    const bubble = () => document.querySelector(".bobby-bubble")?.textContent;
    const click = (n: number) => act(() => (sceneProps.at(-1)!.onClicks as (n: number) => void)(n));
    const arrive = async () => {
      const page = render(
        <NextIntlClientProvider locale="pt" messages={pt}>
          <MascotStage />
        </NextIntlClientProvider>,
      );
      await act(async () => {});
      act(() => (sceneProps.at(-1)!.onFirstFrame as () => void)());
      return page;
    };

    beforeEach(() => {
      localStorage.clear();
      sessionStorage.clear();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    });
    afterEach(() => {
      cleanup();
      act(() => setGamePhase("idle"));
      vi.useRealTimers();
      sessionStorage.clear();
    });

    it("the page's text cannot be selected from the first click on him until the count is lost", async () => {
      await arrive();
      expect(egg()).toBe(false);
      click(1);
      expect(egg()).toBe(true);
      wait(1400);
      click(2);
      wait(1400);
      expect(egg()).toBe(true); // counted from the last click
      wait(600);
      expect(egg()).toBe(false);
    });

    it("nor while he goes for the light, however long after the last click", async () => {
      await arrive();
      click(1);
      act(() => setGamePhase("armed"));
      wait(3000);
      expect(egg()).toBe(true);
      act(() => setGamePhase("idle"));
      expect(egg()).toBe(false);
    });

    it("leaving the page in the middle of the clicks gives the selection back", async () => {
      const page = await arrive();
      click(1);
      expect(egg()).toBe(true);
      page.unmount();
      expect(egg()).toBe(false);
    });

    it("says hello first, and the invitation to the sounds after it", async () => {
      await arrive();
      wait(500);
      expect(bubble()).toBe(pt.bobby.hello[0]);
      wait(2450);
      wait(350);
      expect(bubble()).toBe(pt.bobby.sound[0]);
    });

    it("goes straight to the invitation with who was already greeted, once", async () => {
      sessionStorage.setItem("bobby-hello", "1");
      const page = await arrive();
      wait(500);
      expect(bubble()).toBe(pt.bobby.sound[0]);
      page.unmount();
      await arrive();
      wait(500);
      expect(bubble()).toBeUndefined();
    });
  });

  describe("when the window shrinks below 1024 px before the 3D is up", () => {
    let big: boolean;
    let idle: Map<number, () => void>;
    let resize: (toBig: boolean) => void;
    const flushIdle = () =>
      act(async () => {
        const runs = [...idle.values()];
        idle.clear();
        runs.forEach((run) => run());
      });
    const endIntro = () => act(async () => void delete document.documentElement.dataset.intro);

    beforeEach(() => {
      big = true;
      idle = new Map();
      const listeners = new Set<() => void>();
      vi.stubGlobal("matchMedia", (q: string) => ({
        get matches() {
          return q.includes("min-width") && big;
        },
        addEventListener: (_: string, run: () => void) => q.includes("min-width") && listeners.add(run),
        removeEventListener: (_: string, run: () => void) => listeners.delete(run),
      }));
      let id = 0;
      vi.stubGlobal("requestIdleCallback", (run: () => void) => (idle.set(++id, run), id));
      vi.stubGlobal("cancelIdleCallback", (n: number) => idle.delete(n));
      resize = (toBig) =>
        act(() => {
          big = toBig;
          listeners.forEach((run) => run());
        });
      document.documentElement.dataset.intro = "play";
      render(
        <NextIntlClientProvider locale="pt" messages={pt}>
          <MascotStage />
        </NextIntlClientProvider>,
      );
    });
    afterEach(() => {
      delete document.documentElement.dataset.intro;
    });

    it("brings the phone Bobby, never the desktop one, when it shrinks during the opening", async () => {
      resize(false);
      await endIntro();
      await flushIdle();
      expect(sceneProps.length).toBeGreaterThan(0);
      for (const props of sceneProps) expect(props.phone).toBe(true);
    });

    it("brings the phone Bobby, never the desktop one, when it shrinks in the idle wait after the opening", async () => {
      await endIntro();
      resize(false);
      await flushIdle();
      expect(sceneProps.length).toBeGreaterThan(0);
      for (const props of sceneProps) expect(props.phone).toBe(true);
    });

    it("still brings the 3D in when it grows back during the opening", async () => {
      resize(false);
      resize(true);
      await endIntro();
      await flushIdle();
      expect(sceneProps.length).toBeGreaterThan(0);
    });
  });
});
