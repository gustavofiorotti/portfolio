import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SPEAKER_OFF, SPEAKER_ON } from "./morph-icons";
import { SpeakerIcon } from "./SpeakerIcon";

const reduced = (matches: boolean) => vi.stubGlobal("matchMedia", () => ({ matches }));
const open = () => {
  const { container, rerender } = render(<SpeakerIcon on={false} />);
  return {
    strokes: () => container.querySelectorAll("path")[1].getAttribute("d"),
    turn: (on: boolean, ms: number) => {
      rerender(<SpeakerIcon on={on} />);
      act(() => void vi.advanceTimersByTime(ms));
    },
  };
};

describe("SpeakerIcon", () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("bends the × into the waves and back, through shapes in between", () => {
    reduced(false);
    const { strokes, turn } = open();
    expect(strokes()).toBe(SPEAKER_OFF);
    turn(true, 100);
    expect([SPEAKER_OFF, SPEAKER_ON]).not.toContain(strokes());
    turn(true, 500);
    expect(strokes()).toBe(SPEAKER_ON);
    turn(false, 600);
    expect(strokes()).toBe(SPEAKER_OFF);
  });

  it("with reduced motion changes at once", () => {
    reduced(true);
    const { strokes, turn } = open();
    turn(true, 20);
    expect(strokes()).toBe(SPEAKER_ON);
  });
});
