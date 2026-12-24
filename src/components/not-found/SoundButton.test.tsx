import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { SoundButton } from "./SoundButton";

describe("SoundButton", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("starts off, turns the sounds on and off, and says which", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(<SoundButton text={pt.notFound} />);
    const button = screen.getByRole("button", { name: "Sons" });
    expect([button.getAttribute("aria-pressed"), button.title]).toEqual(["false", "Ligar os sons"]);
    act(() => void fireEvent.click(button));
    expect([button.getAttribute("aria-pressed"), button.title]).toEqual(["true", "Desligar os sons"]);
    act(() => void fireEvent.click(button));
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });
});
