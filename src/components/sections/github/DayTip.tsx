"use client";
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

const GAP = 8; // px between the cell and the tooltip
const EDGE = 16; // a cell whose center is this close to a faded edge counts as hidden

/**
 * Tooltip for one day of the grid. It is portaled to <body> and fixed over the viewport: <main> is
 * a layer of its own (z-index 1) under Bobby's canvas (16), so inside it Bobby walking by would
 * cover the tooltip. Placed above `anchor`, kept inside `container`'s width; it follows any scroll
 * and hides while its cell is scrolled out of the grid's view. Visual only (aria-hidden):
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
      const x = Math.max(box.left, Math.min(box.right - w, cx - w / 2));
      const y = cell.top - tip.offsetHeight - GAP;
      tip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      tip.style.visibility = visible ? "" : "hidden";
      body.current?.style.setProperty("--tip-origin", `${Math.round(cx - x)}px`);
    };
    place();
    // capture: the page's scroll and the grid's own horizontal scroll
    window.addEventListener("scroll", place, { capture: true, passive: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
    };
  }, [anchor, container, scroller, title, date]);

  return createPortal(
    // above Bobby's canvas (16) and the dock (17), under the header (50)
    <div ref={outer} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-20">
      <div
        ref={body}
        data-open={open || undefined}
        className="gh-tip-body rounded-[10px] bg-fg px-3 py-2 whitespace-nowrap text-bg shadow-[0_12px_30px_-12px_var(--shadow-lift)]"
      >
        <div className="text-[13px] leading-tight font-semibold">{title}</div>
        <div className="mt-0.5 text-xs leading-tight opacity-70">{date}</div>
      </div>
    </div>,
    document.body,
  );
}
