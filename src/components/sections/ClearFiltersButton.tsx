"use client";
import { useEffect, useRef, useState } from "react";
import { lerpPath } from "@/lib/motion-utils";
import { useTween } from "@/lib/use-tween";
import { CROSS, DOT, RESTART } from "@/components/ui/morph-icons";
import { ButtonLight } from "@/components/ui/ButtonLight";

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
      <ButtonLight border />
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}
