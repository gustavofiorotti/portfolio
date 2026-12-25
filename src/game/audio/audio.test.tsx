import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gameAudio } from "./index";
import { piece, TUNE } from "./music";
import { isMuted, setMuted } from "./muted";
import { mixAt } from "./places";
import { SoundButton } from "./SoundButton";

const button = () =>
  render(
    <NextIntlClientProvider locale="pt" messages={{ game: { mute: "Desligar o som", unmute: "Ligar o som" } }}>
      <SoundButton />
    </NextIntlClientProvider>,
  );

beforeEach(() => setMuted(false));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("sound button", () => {
  it("turns the sound off and on, and remembers it", () => {
    button();
    fireEvent.click(screen.getByRole("button", { name: "Desligar o som" }));
    expect(isMuted()).toBe(true);
    expect(localStorage.getItem("game-muted")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Ligar o som" }));
    expect(isMuted()).toBe(false);
  });

  it("M does the same, except as a shortcut of the browser or held down", () => {
    button();
    act(() => void fireEvent.keyDown(window, { code: "KeyM", metaKey: true }));
    act(() => void fireEvent.keyDown(window, { code: "KeyM", repeat: true }));
    expect(isMuted()).toBe(false);
    act(() => void fireEvent.keyDown(window, { code: "KeyM" }));
    expect(isMuted()).toBe(true);
  });
});

describe("game audio", () => {
  it("creates nothing before a gesture", () => {
    const made = vi.fn();
    vi.stubGlobal("AudioContext", class { constructor() { made(); throw new Error("no device"); } });
    gameAudio.arm();
    gameAudio.cue("break");
    expect(made).not.toHaveBeenCalled();
    // and a device without audio does not break the game
    fireEvent.pointerUp(window);
    expect(made).toHaveBeenCalledTimes(1);
    gameAudio.stop();
    fireEvent.pointerUp(window);
    expect(made).toHaveBeenCalledTimes(1);
  });
});

describe("the place", () => {
  const level = {
    sections: [
      { id: "1", fromX: 0, toX: 24, theme: "under-page" },
      { id: "2", fromX: 24, toX: 52, theme: "card-depot" },
    ],
  } as never;
  it("blends at the border and always adds up to one", () => {
    expect([...mixAt(level, 10, 0).mix].map(([s, share]) => [s.id, share])).toEqual([["1", 1]]);
    expect([...mixAt(level, 24, 0).mix.values()][0]).toBeCloseTo(0.5);
    for (let x = -3; x < 60; x += 0.7) expect([...mixAt(level, x, 0).mix.values()].reduce((a, b) => a + b)).toBeCloseTo(1);
  });
});

describe("the tune", () => {
  it("is only heard whole with Bobby: no piece along the way reaches its end", () => {
    for (let place = 0; place < 20; place++) {
      const notes = piece(place);
      expect(notes).toHaveLength(3);
      expect(TUNE.slice(-4).join(" ")).not.toContain(notes.join(" "));
    }
  });
});
