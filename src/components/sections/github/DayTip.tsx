"use client";
import { useLayoutEffect, useRef } from "react";

const GAP = 8; // px between the cell and the tooltip
const EDGE = 16; // a cell whose center is this close to a faded edge counts as hidden

/**
 * Tooltip for one day of the grid. It lives outside the masked scroller (so the fade never clips
 * it), absolutely placed in `container`, above `anchor`, kept inside the container's width. It
 * follows the scroller and hides while its cell is scrolled out of view. Visual only (aria-hidden):
 * the cell's own label carries the same text for screen readers.
 */
export function DayTip({
  anchor,
  container,
  scroller,
  open,
  title,
  date,
}: {
  anchor: HTMLElement | null;
  container: HTMLElement | null;
  scroller: HTMLElement | null;
  open: boolean;
  title: string;
  date: string;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const tip = outer.current;
    if (!tip || !anchor || !container) return;
    const place = () => {
      const box = container.getBoundingClientRect();
      const cell = anchor.getBoundingClientRect();
      const cx = cell.left + cell.width / 2;
      const view = scroller?.getBoundingClientRect();
      // only a faded edge hides weeks; at an edge without fade the cell is fully visible
      const fade = scroller?.dataset.fade ?? "";
      const left = fade === "left" || fade === "both" ? EDGE : 0;
      const right = fade === "right" || fade === "both" ? EDGE : 0;
      const visible = !view || (cx > view.left + left && cx < view.right - right);
      const w = tip.offsetWidth;
      const x = Math.max(0, Math.min(box.width - w, cx - box.left - w / 2));
      const y = cell.top - box.top - tip.offsetHeight - GAP;
      tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      tip.style.visibility = visible ? "" : "hidden";
      body.current?.style.setProperty("--tip-origin", `${Math.round(cx - box.left - x)}px`);
    };
    place();
    scroller?.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      scroller?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [anchor, container, scroller, title, date]);

  return (
    <div ref={outer} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-10">
      <div
        ref={body}
        data-open={open || undefined}
        className="gh-tip-body rounded-[10px] bg-fg px-3 py-2 whitespace-nowrap text-bg shadow-[0_12px_30px_-12px_var(--shadow-lift)]"
      >
        <div className="text-[13px] leading-tight font-semibold">{title}</div>
        <div className="mt-0.5 text-xs leading-tight opacity-70">{date}</div>
      </div>
    </div>
  );
}
