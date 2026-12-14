"use client";
import { useEffect, useRef, useState } from "react";
import { lerpPath } from "@/lib/motion-utils";
import { useTween } from "@/lib/use-tween";

// × written as curves (two straight ones) so it shares the commands of ↺ "start over"
export const CROSS = "M6 6 C7 7 8 8 9 9 C10 10 11 11 12 12 C13 13 14 14 15 15 C16 16 17 17 18 18 M18 6 L12 12 L6 18";
// the × collapsed into its centre: it draws itself out of this point when the button appears
export const DOT = CROSS.replace(/-?\d*\.?\d+/g, "12");
export const RESTART = "M4 12 C4 16.42 7.58 20 12 20 C16.42 20 20 16.42 20 12 C20 7.58 16.42 4 12 4 C9.5 4 6.5 5.5 4.6 8.2 M4.6 3.4 L4.6 8.2 L9.4 8.2";
const APPEAR_DELAY_MS = 60;

/**
 * "Limpar filtros": its × draws itself out of a dot as the button appears and, under the mouse
 * (or the keyboard focus), turns into ↺, the whole selection going back to the start.
 */
export function ClearFiltersButton({ label, onClear }: { label: string; onClear: () => void }) {
  const [drawn, setDrawn] = useState(false);
  const [hover, setHover] = useState(false);
  // a tap also fires mouseenter afterwards (compatibility events): it would leave the button stuck
  // as ↺, so the morph follows only a mouse (the pointer events come first and tell which it was)
  const pointerType = useRef("mouse");
  useEffect(() => {
    const id = setTimeout(() => setDrawn(true), APPEAR_DELAY_MS);
    return () => clearTimeout(id);
  }, []);
  const appear = useTween(drawn ? 1 : 0, 520);
  const turn = useTween(hover ? 1 : 0, hover ? 520 : 420);
  const d = lerpPath(lerpPath(DOT, CROSS, appear), RESTART, turn);
  return (
    <button
      type="button"
      onClick={onClear}
      onPointerEnter={(e) => (pointerType.current = e.pointerType)}
      onMouseEnter={() => pointerType.current === "mouse" && setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHover(true)}
      onBlur={() => setHover(false)}
      className="soft-btn flex h-11 sm:h-9 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line bg-transparent pr-3 pl-3.5 text-sm font-medium text-muted"
    >
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}
