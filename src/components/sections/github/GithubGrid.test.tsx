import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";
import { isoDay } from "@/lib/github-calendar";
import { GithubGrid } from "./GithubGrid";

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn(); // jsdom has no layout
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// two weeks; the snapshot ends on Saturday 2026-11-14
const weeks = [Array(7).fill(1), Array(7).fill(2)];
const counts = [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13]];
const SAT = isoDay("2026-11-14")!;

function renderGrid(locale: "pt" | "en", now: Date, c: (number | null)[][] | null = counts) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "pt" ? pt : en}>
      <GithubGrid weeks={weeks} counts={c ?? undefined} lastDay={SAT} label="101" />
    </NextIntlClientProvider>,
  );
}

const cells = () => screen.getAllByRole("gridcell");
const tip = (container: HTMLElement) => container.querySelector(".gh-tip-body");

describe("GithubGrid", () => {
  it("ends on the visitor's today even with an older snapshot", () => {
    renderGrid("pt", new Date(2026, 10, 15, 9)); // Sunday
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(7);
    expect(rows.map((r) => r.querySelectorAll("[role=gridcell]").length)).toEqual([2, 1, 1, 1, 1, 1, 1]); // last week: only Sunday
    expect(screen.getByRole("gridcell", { name: "Ainda sem dados, domingo, 15 de novembro de 2026" })).toBeTruthy();
  });

  it("labels every day with its count (zero, one, many) and full date, in PT and EN", () => {
    renderGrid("pt", new Date(2026, 10, 14, 12));
    expect(screen.getByRole("gridcell", { name: "Nenhuma contribuição, domingo, 1 de novembro de 2026" })).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: "1 contribuição, segunda-feira, 2 de novembro de 2026" })).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: "13 contribuições, sábado, 14 de novembro de 2026" })).toBeTruthy();
    cleanup();
    renderGrid("en", new Date(2026, 10, 14, 12));
    expect(screen.getByRole("gridcell", { name: "No contributions, Sunday, November 1, 2026" })).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: "1 contribution, Monday, November 2, 2026" })).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: "2 contributions, Tuesday, November 3, 2026" })).toBeTruthy();
  });

  it("an old snapshot without counts still dates every day", () => {
    renderGrid("en", new Date(2026, 10, 14, 12), null);
    expect(screen.getByRole("gridcell", { name: "No data yet, Saturday, November 14, 2026" })).toBeTruthy();
  });

  it("is a single Tab stop on today, and the arrows move between days", () => {
    renderGrid("pt", new Date(2026, 10, 14, 12));
    const stops = cells().filter((c) => c.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("aria-label")).toMatch(/^13 contribuições, sábado/);
    act(() => stops[0].focus());
    fireEvent.keyDown(stops[0], { key: "ArrowLeft" });
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^6 contribuições, sábado, 7 de novembro/);
    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^5 contribuições, sexta-feira, 6 de novembro/);
    expect(cells().filter((c) => c.tabIndex === 0)).toEqual([document.activeElement]);
  });

  it("hover shows the tooltip with the day, and leaving hides it", () => {
    const { container } = renderGrid("pt", new Date(2026, 10, 14, 12));
    const day = screen.getByRole("gridcell", { name: /^2 contribuições/ });
    fireEvent.pointerMove(day, { pointerType: "mouse", clientX: 10, clientY: 10 });
    expect(tip(container)?.textContent).toBe("2 contribuiçõesterça-feira, 3 de novembro de 2026");
    expect(tip(container)?.hasAttribute("data-open")).toBe(true);
    expect(day.hasAttribute("data-active")).toBe(true);
    fireEvent.pointerLeave(day.closest("[role=grid]")!);
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
  });

  it("like GitHub, scrolling under a resting mouse neither opens it nor keeps it open", () => {
    const { container } = renderGrid("pt", new Date(2026, 10, 14, 12));
    const day = screen.getByRole("gridcell", { name: /^2 contribuições/ });
    fireEvent.pointerMove(document.body, { pointerType: "mouse", clientX: 40, clientY: 40 });
    fireEvent.pointerMove(day, { pointerType: "mouse", clientX: 40, clientY: 40 }); // page scrolled, mouse still
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
    fireEvent.pointerMove(day, { pointerType: "mouse", clientX: 41, clientY: 40 });
    expect(tip(container)?.hasAttribute("data-open")).toBe(true);
    fireEvent.scroll(window);
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
  });

  it("a tap opens the tooltip, a second tap or a tap outside closes it", () => {
    const { container } = renderGrid("en", new Date(2026, 10, 14, 12));
    const day = screen.getByRole("gridcell", { name: /^1 contribution,/ });
    fireEvent.pointerDown(day, { pointerType: "touch" });
    fireEvent.click(day);
    expect(tip(container)?.textContent).toBe("1 contributionMonday, November 2, 2026");
    expect(tip(container)?.hasAttribute("data-open")).toBe(true);
    fireEvent.pointerDown(day, { pointerType: "touch" });
    fireEvent.click(day);
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
    fireEvent.pointerDown(day, { pointerType: "touch" });
    fireEvent.click(day);
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
  });

  it("leaves browser shortcuts alone and Escape closes a hover tooltip", () => {
    const { container } = renderGrid("pt", new Date(2026, 10, 14, 12));
    const today = cells().find((c) => c.tabIndex === 0)!;
    act(() => today.focus());
    const alt = fireEvent.keyDown(today, { key: "ArrowLeft", altKey: true });
    const cmd = fireEvent.keyDown(today, { key: "ArrowLeft", metaKey: true });
    expect([alt, cmd]).toEqual([true, true]); // not prevented
    expect(document.activeElement).toBe(today);
    const day = screen.getByRole("gridcell", { name: /^2 contribuições/ });
    fireEvent.pointerMove(day, { pointerType: "mouse", clientX: 10, clientY: 10 });
    expect(tip(container)?.hasAttribute("data-open")).toBe(true);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
  });

  it("a pen opens on tap, not on hover; cells carry their column index", () => {
    const { container } = renderGrid("pt", new Date(2026, 10, 14, 12));
    const day = screen.getByRole("gridcell", { name: /^2 contribuições/ });
    expect(day.getAttribute("aria-colindex")).toBe("1");
    expect(tip(container)?.hasAttribute("data-open")).toBe(false); // mounted closed, so the first one fades in
    fireEvent.pointerMove(day, { pointerType: "pen", clientX: 10, clientY: 10 });
    expect(tip(container)?.hasAttribute("data-open")).toBe(false);
    fireEvent.pointerDown(day, { pointerType: "pen" });
    fireEvent.click(day);
    expect(tip(container)?.hasAttribute("data-open")).toBe(true);
  });
});
