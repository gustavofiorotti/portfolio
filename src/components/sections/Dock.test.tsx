import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt.json";
import { CONTACT } from "@/lib/contact";
import { MORPHS } from "@/components/ui/MorphIcon";
import { Dock } from "./Dock";

function renderDock() {
  return render(
    <NextIntlClientProvider locale="pt" messages={pt}>
      <Dock />
    </NextIntlClientProvider>,
  );
}

describe("Dock", () => {
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("lists e-mail, LinkedIn, X, GitHub and Instagram in this order, each with a name", () => {
    renderDock();
    const items = screen.getByRole("navigation", { name: pt.contact.dockLabel }).querySelectorAll("a, button");
    expect([...items].map((el) => el.getAttribute("aria-label"))).toEqual([
      "Copiar e-mail",
      "LinkedIn (abre em nova aba)",
      "X (@gufiorotti) (abre em nova aba)",
      "GitHub (abre em nova aba)",
      "Instagram (@gufiorotti) (abre em nova aba)",
    ]);
    expect(screen.getByRole("link", { name: /GitHub/ }).getAttribute("href")).toBe(CONTACT.github);
  });

  it("copies the e-mail (no mailto), shows a toast and morphs the icon into a check for ~2 s", async () => {
    const toasts: string[] = [];
    const onToast = (e: Event) => toasts.push((e as CustomEvent<string>).detail);
    window.addEventListener("app-toast", onToast);
    const cheers = vi.fn();
    window.addEventListener("gufi-happy", cheers);
    const { container } = renderDock();
    const mail = () => container.querySelector("button path")!.getAttribute("d");
    expect(screen.queryByRole("link", { name: /mailto/ })).toBeNull();
    expect(mail()).toBe(MORPHS.mail.from);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copiar e-mail" }));
    });
    expect(writeText).toHaveBeenCalledWith(CONTACT.email);
    expect(toasts).toEqual(["E-mail copiado"]);
    expect(cheers).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(600));
    expect(mail()).toBe(MORPHS.mail.to);

    act(() => vi.advanceTimersByTime(1400)); // still a check before the 2 s mark
    expect(mail()).toBe(MORPHS.mail.to);
    act(() => vi.advanceTimersByTime(600 + 600)); // timer fires, then the morph back plays
    expect(mail()).toBe(MORPHS.mail.from);
    window.removeEventListener("app-toast", onToast);
    window.removeEventListener("gufi-happy", cheers);
  });

  it("does not celebrate when the browser blocks the clipboard", async () => {
    writeText.mockRejectedValue(new Error("blocked"));
    const cheers = vi.fn();
    window.addEventListener("gufi-happy", cheers);
    renderDock();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copiar e-mail" }));
    });
    expect(cheers).not.toHaveBeenCalled();
    window.removeEventListener("gufi-happy", cheers);
  });

  it("updates the sizes once per animation frame and resets on leave", () => {
    const { container } = renderDock();
    const nav = screen.getByRole("navigation");
    const widths = () => [...container.querySelectorAll<HTMLElement>(".dock-icon")].map((el) => el.style.width);
    // jsdom has no layout: the bar's center sits at clientX 0, over the middle icon
    for (const clientX of [-30, -10, 0]) fireEvent.pointerMove(nav, { pointerType: "mouse", clientX, clientY: 20 });
    expect(widths()).toEqual(["42px", "42px", "42px", "42px", "42px"]);
    act(() => vi.advanceTimersByTime(16));
    expect(widths()[2]).toBe("60px");
    fireEvent.pointerLeave(nav, { pointerType: "mouse" });
    act(() => vi.advanceTimersByTime(16));
    expect(widths()).toEqual(["42px", "42px", "42px", "42px", "42px"]);
  });

  it("magnifies under a sliding finger, presses on a tap and never opens a link after a slide", () => {
    const { container } = renderDock();
    const nav = screen.getByRole("navigation");
    const icons = () => [...container.querySelectorAll<HTMLElement>(".dock-icon")];
    const github = screen.getByRole("link", { name: /GitHub/ });
    const opened = vi.fn((e: Event) => e.preventDefault());
    github.addEventListener("click", opened);

    // a tap: pressure feedback on the icon under the finger, released on lift
    fireEvent.pointerDown(nav, { pointerType: "touch", clientX: 0, clientY: 20 });
    expect(icons()[2].classList.contains("is-pressed")).toBe(true);
    fireEvent.pointerUp(nav, { pointerType: "touch", clientX: 0, clientY: 20 });
    expect(icons()[2].classList.contains("is-pressed")).toBe(false);

    // a slide: the icons grow while the finger moves, and lifting it opens nothing
    fireEvent.pointerDown(nav, { pointerType: "touch", clientX: -40, clientY: 20 });
    fireEvent.pointerMove(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    act(() => vi.advanceTimersByTime(16));
    expect(icons().some((el) => parseInt(el.style.width) > 42)).toBe(true);
    expect(icons().some((el) => el.classList.contains("is-pressed"))).toBe(false);
    fireEvent.pointerUp(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    fireEvent.click(github);
    expect(opened).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(16));
    expect(icons().map((el) => el.style.width)).toEqual(["42px", "42px", "42px", "42px", "42px"]);

    // after that, a normal tap does open it
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(github);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("a new tap right after a slide opens the link (the slide's click guard is cleared)", () => {
    renderDock();
    const nav = screen.getByRole("navigation");
    const github = screen.getByRole("link", { name: /GitHub/ });
    const opened = vi.fn((e: Event) => e.preventDefault());
    github.addEventListener("click", opened);
    fireEvent.pointerDown(nav, { pointerType: "touch", clientX: -40, clientY: 20 });
    fireEvent.pointerMove(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    fireEvent.pointerUp(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    // no click followed the slide; 100 ms later the visitor taps
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerDown(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    fireEvent.pointerUp(nav, { pointerType: "touch", clientX: 30, clientY: 20 });
    fireEvent.click(github);
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
