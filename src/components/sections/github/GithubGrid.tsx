"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { contributionLevel } from "@/lib/github";
import { alignDays, dayToDate, localDay } from "@/lib/github-calendar";
import { EdgeFadeScroll } from "./EdgeFadeScroll";
import { DayTip } from "./DayTip";
import { lastDrawn, moveCursor, type Pos } from "./grid-nav";
import "./github-grid.css";

const cell = (level: number) => `var(--gh-${level})`;
const noSubscribe = () => () => {};
const todayOnClient = () => localDay(new Date()); // a number, so the snapshot is stable
const noTodayOnServer = () => null;
const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

type Active = Pos & { via: "hover" | "touch" | "focus" };

const posOf = (target: EventTarget | null): Pos | null => {
  const el = (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-c]");
  return el ? { c: Number(el.dataset.c), d: Number(el.dataset.d) } : null;
};
const cellAt = (grid: HTMLElement | null, p: Pos | null) => (p ? (grid?.querySelector<HTMLElement>(`[data-c="${p.c}"][data-d="${p.d}"]`) ?? null) : null);
const same = (a: Pos | null, b: Pos | null) => !!a && !!b && a.c === b.c && a.d === b.d;

/**
 * The contribution cells, in an edge-faded horizontal scroller. The static HTML shows the snapshot
 * as built; after hydration the grid lines up with the visitor's today (github-calendar.ts) and
 * becomes an ARIA grid (rows are weekdays): one Tab stop, arrows move between days, and each day
 * shows its date and count in a tooltip on hover, tap or keyboard focus.
 */
export function GithubGrid({ weeks, counts, lastDay, label }: { weeks: (number | null)[][]; counts?: (number | null)[][]; lastDay: number; label: string }) {
  const t = useTranslations("about.github");
  const locale = useLocale();
  const today = useSyncExternalStore(noSubscribe, todayOnClient, noTodayOnServer);
  const live = today !== null;
  const grid = useMemo(() => alignDays(weeks, counts, lastDay, today ?? lastDay), [weeks, counts, lastDay, today]);

  const texts = useMemo(() => {
    if (!live) return null;
    const fmt = new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return grid.map((week) =>
      week.map(({ day, level, count }) => {
        if (level === null) return null;
        const title = count === null ? t("noData") : t("day", { count });
        const date = fmt.format(dayToDate(day));
        return { title, date, label: t("cell", { title, date }) };
      }),
    );
  }, [live, grid, locale, t]);

  const [active, setActive] = useState<Active | null>(null);
  const [shown, setShown] = useState<Active | null>(null); // the last day shown, so the tooltip fades out with its text
  if (active && active !== shown) setShown(active);
  const [cursor, setCursor] = useState<Pos | null>(null);
  const tabStop = cursor && grid[cursor.c]?.[cursor.d]?.level != null ? cursor : lastDrawn(grid);

  const [wrap, setWrap] = useState<HTMLDivElement | null>(null);
  const [gridEl, setGridEl] = useState<HTMLDivElement | null>(null);
  const pointer = useRef("mouse");

  // a tooltip opened by a tap closes on a tap anywhere else
  useEffect(() => {
    if (active?.via !== "touch") return;
    const close = (e: Event) => {
      if (!gridEl?.contains(e.target as Node)) setActive(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [active?.via, gridEl]);

  // Escape closes the tooltip however it was opened (WCAG 1.4.13)
  useEffect(() => {
    if (!active) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);

  const onPointerOver = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return; // touch and pen open it on tap (onClick)
    const p = posOf(e.target);
    if (p) setActive({ ...p, via: "hover" });
  };
  const onPointerLeave = () => setActive((a) => (a?.via === "hover" ? null : a));
  const onClick = (e: MouseEvent) => {
    if (pointer.current === "mouse") return; // hover already shows it
    const p = posOf(e.target);
    if (p) setActive((a) => (same(a, p) ? null : { ...p, via: "touch" }));
  };
  const onFocus = (e: FocusEvent) => {
    const p = posOf(e.target);
    if (!p) return;
    setCursor(p);
    if ((e.target as HTMLElement).matches(":focus-visible")) setActive({ ...p, via: "focus" });
  };
  const onBlur = (e: FocusEvent) => {
    if (!gridEl?.contains(e.relatedTarget as Node)) setActive((a) => (a?.via === "focus" ? null : a));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    const ours = e.key === "Home" || e.key === "End" || (!mod && e.key.startsWith("Arrow"));
    if (e.altKey || !ours) return; // leave browser shortcuts (Alt/Cmd+arrows: back, forward) alone
    const from = posOf(e.target);
    if (!from) return;
    const to = moveCursor(grid, from, e.key, mod);
    e.preventDefault(); // arrows never scroll the page from inside the grid
    if (!to) return;
    const el = cellAt(gridEl, to);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    setCursor(to);
    setActive({ ...to, via: "focus" });
  };

  const tip = shown && texts?.[shown.c]?.[shown.d];

  return (
    <div ref={setWrap} className="relative">
      <EdgeFadeScroll className="gh-scroll -m-[3px] overflow-x-auto overscroll-x-contain [direction:rtl]">
        <div
          ref={setGridEl}
          role={live ? "grid" : undefined}
          aria-label={live ? label : undefined}
          aria-hidden={live ? undefined : true}
          aria-rowcount={live ? 7 : undefined}
          aria-colcount={live ? grid.length : undefined}
          className="ml-auto flex w-max flex-col gap-[3px] p-[3px] [direction:ltr]"
          onPointerOver={onPointerOver}
          onPointerLeave={onPointerLeave}
          onPointerDown={(e) => {
            pointer.current = e.pointerType;
          }}
          onClick={onClick}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        >
          {DAYS.map((d) => (
            <div key={d} role={live ? "row" : undefined} className="flex gap-[3px]">
              {/* days outside the calendar (after today) keep their slot but are not drawn, like GitHub */}
              {grid.map(({ [d]: day }, c) =>
                day.level === null ? (
                  <span key={c} className="size-[15px]" aria-hidden={live ? true : undefined} />
                ) : (
                  <span
                    key={c}
                    data-c={c}
                    data-d={d}
                    data-active={same(active, { c, d }) || undefined}
                    role={live ? "gridcell" : undefined}
                    aria-colindex={live ? c + 1 : undefined}
                    aria-label={texts?.[c]?.[d]?.label}
                    tabIndex={live ? (same(tabStop, { c, d }) ? 0 : -1) : undefined}
                    className="gh-cell size-[15px] rounded-[4px]"
                    style={{ background: cell(contributionLevel(day.level)) }}
                  />
                ),
              )}
            </div>
          ))}
        </div>
      </EdgeFadeScroll>
      {/* mounted closed from hydration on, so even the first tooltip fades in */}
      {texts && (
        <DayTip anchor={cellAt(gridEl, shown)} container={wrap} scroller={gridEl?.parentElement ?? null} open={!!active && !!tip} title={tip ? tip.title : ""} date={tip ? tip.date : ""} />
      )}
    </div>
  );
}
