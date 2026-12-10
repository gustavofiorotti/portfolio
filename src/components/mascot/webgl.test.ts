import { afterEach, describe, expect, it, vi } from "vitest";
import { hasWebGL, resetWebGLProbe } from "./webgl";

afterEach(() => {
  vi.restoreAllMocks();
  resetWebGLProbe();
});

function fakeCanvas(context: object | null) {
  const getContext = vi.fn(() => context);
  vi.spyOn(document, "createElement").mockReturnValue({ getContext } as unknown as HTMLCanvasElement);
  return getContext;
}

describe("hasWebGL", () => {
  it("probes once and releases the probe context", () => {
    const loseContext = vi.fn();
    const getContext = fakeCanvas({ getExtension: (name: string) => (name === "WEBGL_lose_context" ? { loseContext } : null) });
    expect(hasWebGL()).toBe(true);
    expect(hasWebGL()).toBe(true);
    expect(getContext).toHaveBeenCalledTimes(1);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it("is false without WebGL, and remembers it", () => {
    const getContext = fakeCanvas(null);
    expect(hasWebGL()).toBe(false);
    expect(hasWebGL()).toBe(false);
    expect(getContext).toHaveBeenCalledTimes(2); // webgl2, then webgl, on the first call only
  });

  it("is false when creating the context throws", () => {
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(hasWebGL()).toBe(false);
  });
});
