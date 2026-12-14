import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { CROSS, DOT, RESTART } from "@/components/ui/morph-icons";
import { ClearFiltersButton } from "./ClearFiltersButton";
import { ProjectCounter } from "./ProjectCounter";

const shape = (d: string) => d.replace(/-?\d*\.?\d+/g, "#");

describe("ClearFiltersButton", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("dot, × and ↺ share the same commands", () => {
    expect(shape(DOT)).toBe(shape(CROSS));
    expect(shape(RESTART)).toBe(shape(CROSS));
  });

  it("draws the × out of a dot, turns it into ↺ under the mouse and back", () => {
    const onClear = vi.fn();
    render(<ClearFiltersButton label="Limpar filtros" onClear={onClear} />);
    const button = screen.getByRole("button", { name: "Limpar filtros" });
    const d = () => button.querySelector("path")!.getAttribute("d");
    expect(d()).toBe(DOT);
    act(() => vi.advanceTimersByTime(70));
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(CROSS);
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    fireEvent.mouseEnter(button);
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(RESTART);
    fireEvent.mouseLeave(button);
    act(() => vi.advanceTimersByTime(600));
    expect(d()).toBe(CROSS);
    fireEvent.click(button);
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("a finger does not leave it stuck as ↺", () => {
    render(<ClearFiltersButton label="Limpar filtros" onClear={() => {}} />);
    const button = screen.getByRole("button");
    act(() => vi.advanceTimersByTime(70));
    act(() => vi.advanceTimersByTime(600));
    fireEvent.pointerEnter(button, { pointerType: "touch" });
    fireEvent.mouseEnter(button);
    act(() => vi.advanceTimersByTime(600));
    expect(button.querySelector("path")!.getAttribute("d")).toBe(CROSS);
  });
});

describe("ProjectCounter", () => {
  afterEach(cleanup);
  const renderCounter = (props: { shown: number; total: number; filtering: boolean }, locale: "pt" | "en" = "pt") =>
    render(
      <NextIntlClientProvider locale={locale} messages={locale === "pt" ? pt : en}>
        <ProjectCounter {...props} />
      </NextIntlClientProvider>,
    );
  const roll = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLElement>("[aria-hidden] .flex-col")].map((el) => el.style.transform);

  it("reads the whole sentence and rolls the digits to the total when not filtering", () => {
    const { container } = renderCounter({ shown: 5, total: 5, filtering: false });
    expect(screen.getByText("05 projetos").getAttribute("aria-live")).toBe("polite");
    expect(roll(container)).toEqual(["translateY(0em)", "translateY(-6.25em)"]);
  });

  it("rolls to the filtered count and shows “de 05” while filtering", () => {
    const { container } = renderCounter({ shown: 2, total: 5, filtering: true });
    expect(screen.getByText("02 de 05 projetos")).toBeTruthy();
    expect(roll(container)).toEqual(["translateY(0em)", "translateY(-2.5em)"]);
    expect(screen.getByText(/de 05/, { selector: "[aria-hidden] span" }).style.opacity).toBe("1");
  });

  it("keeps the sentence in English", () => {
    renderCounter({ shown: 1, total: 5, filtering: true }, "en");
    expect(screen.getByText("01 of 05 projects")).toBeTruthy();
  });
});
