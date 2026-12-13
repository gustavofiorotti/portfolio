import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Layout } from "./ViewRig";
import { useDepth } from "./useDepth";

const layout = { current: { headX: 100, headY: 100 } as Layout };

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.bobby;
  document.body.innerHTML = "";
});

function frames() {
  const queue: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => queue.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => queue.splice(0));
  return { queue, next: () => queue.splice(0).forEach((cb) => cb(0)) };
}

describe("useDepth", () => {
  it("masks the canvas while he is behind and clears it when he is home", () => {
    const f = frames();
    const el = document.createElement("div");
    const { result } = renderHook(() => useDepth({ current: el }, layout));
    result.current(true);
    expect(document.documentElement.dataset.bobby).toBe("behind");
    expect(f.queue).toHaveLength(1);
    result.current(false);
    expect(document.documentElement.dataset.bobby).toBeUndefined();
    expect(el.style.getPropertyValue("mask-image")).toBe("none");
    expect(f.queue).toHaveLength(0);
  });

  it("stops the loop when the scene goes away mid-run", () => {
    const f = frames();
    const canvas = { current: document.createElement("div") as HTMLElement | null };
    const { result } = renderHook(() => useDepth(canvas, layout));
    result.current(true);
    canvas.current = null; // 3D turned off: the canvas box is gone
    f.next();
    expect(f.queue).toHaveLength(0);
    expect(document.documentElement.dataset.bobby).toBeUndefined();
  });
});
