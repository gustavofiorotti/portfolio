import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ambient, play } from "@/lib/sound";
import { NotFoundScene } from "./NotFoundScene";
import { ASLEEP_MS } from "./useSnore";

vi.mock("@/lib/sound", () => ({ play: vi.fn(), ambient: vi.fn(), hush: vi.fn(), armSound: () => () => {}, toggleSound: vi.fn(), useSound: () => true }));
const count = (fn: typeof play, name: string) => vi.mocked(fn).mock.calls.filter(([n]) => n === name).length;

describe("the 404's flashlight, heard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const open = () => {
    const { container } = render(<NotFoundScene />);
    return { root: container.firstChild as HTMLElement, button: container.querySelector(".mascot-switch")! };
  };

  it("clicks in the dark, and Bobby snores only after it is let go", () => {
    const { root } = open();
    fireEvent.pointerDown(root, { pointerId: 1 });
    expect(count(play, "flash")).toBe(1);
    act(() => void vi.advanceTimersByTime(ASLEEP_MS * 2));
    expect(count(ambient, "snore")).toBe(0);
    fireEvent.pointerUp(root, { pointerId: 1 });
    act(() => void vi.advanceTimersByTime(ASLEEP_MS));
    expect(count(ambient, "snore")).toBe(1);
  });

  it("with the room lit it neither clicks nor puts Bobby to sleep", () => {
    const { root, button } = open();
    // held on by the finger on the switch: the light stays, Bobby waits
    fireEvent.pointerDown(button, { pointerId: 7, clientY: 100 });
    fireEvent.pointerMove(button, { pointerId: 7, clientY: 90 });
    fireEvent.pointerMove(button, { pointerId: 7, clientY: 20 });
    expect(root.dataset.lit).toBe("true");
    fireEvent.pointerDown(root, { pointerId: 1 });
    fireEvent.pointerUp(root, { pointerId: 1 });
    act(() => void vi.advanceTimersByTime(ASLEEP_MS * 2));
    expect(root.dataset.lit).toBe("true");
    expect(count(play, "flash")).toBe(0);
    expect(count(ambient, "snore")).toBe(0);
  });
});
