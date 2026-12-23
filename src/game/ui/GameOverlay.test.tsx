import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import GameOverlay from "./GameOverlay";

// jsdom has no WebGL
vi.mock("../render", () => ({
  createRenderer: () => ({ draw() {}, resize() {}, dispose() {}, locate: () => ({ x: 0, y: 0, size: 1 }) }),
}));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

const open = (onExit = vi.fn()) => ({
  onExit,
  ...render(
    <NextIntlClientProvider locale="pt" messages={pt} timeZone="America/Sao_Paulo">
      <GameOverlay dark checkpoint={0} ready onPlace={() => {}} onExit={onExit} />
    </NextIntlClientProvider>,
  ),
});

describe("GameOverlay", () => {
  it("takes the focus, holds the page still and gives it back on the way out", () => {
    const { unmount } = open();
    expect(document.activeElement).toBe(screen.getByRole("dialog"));
    expect(document.documentElement.style.overflow).toBe("hidden");
    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("leaves with Esc and with the button", () => {
    const { onExit } = open();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: pt.game.exit }));
    expect(onExit).toHaveBeenCalledTimes(2);
  });
});
