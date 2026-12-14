import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { MORPHS } from "@/components/ui/MorphIcon";
import { ResumeActions } from "./ResumeActions";
import { CHECK, DOWNLOAD } from "./resume-icons";

describe("ResumeActions", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <ResumeActions url="/cv.pdf" download="/cv-download.pdf" />
      </NextIntlClientProvider>,
    );
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const d = (el: HTMLElement) => el.querySelector("path")!.getAttribute("d");

  it("“Abrir em nova aba” opens a new tab and stretches ↗ into → on hover", () => {
    const open = screen.getByRole("link", { name: pt.resume.openNewTab });
    expect(open.getAttribute("href")).toBe("/cv.pdf");
    expect(open.getAttribute("target")).toBe("_blank");
    expect(d(open)).toBe(MORPHS.arrow.from);
    fireEvent.mouseEnter(open);
    act(() => vi.advanceTimersByTime(600));
    expect(d(open)).toBe(MORPHS.arrow.to);
  });

  it("“Baixar” turns its arrow into ✓ after the click and back after a while", () => {
    const save = screen.getByRole("link", { name: pt.resume.download });
    expect(save.hasAttribute("download")).toBe(true);
    expect(d(save)).toBe(DOWNLOAD);
    fireEvent.click(save);
    act(() => vi.advanceTimersByTime(600));
    expect(d(save)).toBe(CHECK);
    act(() => vi.advanceTimersByTime(2200));
    act(() => vi.advanceTimersByTime(600));
    expect(d(save)).toBe(DOWNLOAD);
  });
});
