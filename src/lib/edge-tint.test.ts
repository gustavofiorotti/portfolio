import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const strips = () => [...document.querySelectorAll("body > .edge-tint")].map((e) => e.className.replace("edge-tint edge-tint-", ""));

describe("retintEdges", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => (cb(0), 0));
    vi.stubGlobal("scrollY", 0);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("leaves clean edges alone: a strip would turn them into opaque bands", async () => {
    const { retintEdges } = await import("./edge-tint");
    retintEdges();
    expect(strips()).toEqual([]);
  });

  it("on a scrolled page only the top is read again", async () => {
    const { retintEdges } = await import("./edge-tint");
    vi.stubGlobal("scrollY", 400);
    retintEdges();
    expect(strips()).toEqual(["top"]);
  });

  it("once something covered the screen, both edges are read again, even after it closed", async () => {
    const { retintEdges, useCoversScreen } = await import("./edge-tint");
    const { rerender } = renderHook(({ open }) => useCoversScreen(open), { initialProps: { open: false } });
    retintEdges();
    expect(strips()).toEqual([]);
    rerender({ open: true });
    rerender({ open: false });
    retintEdges();
    expect(strips()).toEqual(["top", "bottom"]);
    retintEdges(); // a quick second switch does not pile them up
    expect(strips()).toHaveLength(2);
    vi.advanceTimersByTime(200);
    expect(strips()).toEqual([]);
  });
});
