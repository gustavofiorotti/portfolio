"use client";
import { useEffect, useRef } from "react";

type Via = "hover" | "touch" | "focus";

/**
 * Closes the grid tooltip the way GitHub does: Escape closes it however it was opened (WCAG
 * 1.4.13), a tap outside the grid closes one opened by a tap, and any scroll closes one opened by
 * the pointer (a keyboard-opened tooltip scrolls its own cell into view, so it stays).
 */
export function useTipDismiss(via: Via | undefined, grid: HTMLElement | null, close: () => void) {
  useEffect(() => {
    if (!via) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: Event) => {
      if (via === "touch" && !grid?.contains(e.target as Node)) close();
    };
    const onScroll = () => {
      if (via !== "focus") close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [via, grid, close]);
}

/**
 * Tells whether the current mouse pointermove really moved. Scrolling under a resting pointer makes
 * browsers fire pointer events at the last coordinates, wherever the pointer was before, so the
 * last position is tracked on the whole document (capture phase, before the grid's own handler).
 */
export function useMouseMoved() {
  const moved = useRef(false);
  useEffect(() => {
    let last: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      moved.current = !last || last.x !== e.clientX || last.y !== e.clientY;
      last = { x: e.clientX, y: e.clientY };
    };
    document.addEventListener("pointermove", onMove, { capture: true, passive: true });
    return () => document.removeEventListener("pointermove", onMove, { capture: true });
  }, []);
  return moved;
}
