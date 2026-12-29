import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { SoundToggle } from "./SoundToggle";

vi.mock("@/lib/sound/engine", () => ({ createEngine: () => ({ play() {}, mute() {}, hush() {} }) }));

const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));
const open = (locale: "pt" | "en") => {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "pt" ? pt : en}>
      <SoundToggle />
    </NextIntlClientProvider>,
  );
  return screen.getByRole("button", { name: locale === "pt" ? "Som" : "Sound" });
};

describe("SoundToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("AudioContext", class { state = "running"; async resume() {} async suspend() {} });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // one test: the audio, once started, stays with the module
  it("starts off, even with the sounds chosen before, and follows what is heard", async () => {
    localStorage.setItem("game-muted", "0");
    const button = open("pt");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button);
    await settle();
    expect(button.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem("game-muted")).toBe("1");
  });

  it("as a tile of the phone's menu it says its name and state", () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <SoundToggle tile />
      </NextIntlClientProvider>,
    );
    const tile = screen.getByRole("button", { name: "Sons" });
    expect(tile.textContent).toBe("SonsDesligados");
    expect(tile.classList.contains("sound-toggle")).toBe(false); // Bobby's words look for the header's
  });

  it("is only the speaker, named for screen readers: no word, no tooltip", () => {
    const button = open("en");
    expect(button.textContent).toBe("");
    expect(button.title).toBe("");
  });
});
