import { act, render } from "@testing-library/react";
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
});
