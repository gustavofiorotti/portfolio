"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { rememberChoke } from "./phone";

/** Tries again after this long; one entry per try. */
export const COMEBACK_MS = [6000, 20000];

/**
 * Phones: a hiccup must not take Bobby away for good. Too slow: he first gets lighter (one pixel
 * per point), then leaves and comes back a little later, and only stays out for the visit when it
 * keeps happening. A lost 3D context (the system takes it back when memory is short) comes back too.
 */
export function useComeback({ onPhone, leave, enter }: { onPhone: boolean; leave: () => void; enter: () => void }) {
  const [light, setLight] = useState(false);
  const lighter = useRef(false);
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // turning into a desktop (or the other way round) starts its own 3D: no comeback on top of it
  useEffect(() => () => clearTimeout(timer.current), [onPhone]);

  const goLighter = useCallback(() => {
    lighter.current = true;
    setLight(true);
  }, []);
  /** Takes him out; false when there are no tries left. */
  const outForNow = useCallback(() => {
    leave();
    if (!onPhone || tries.current >= COMEBACK_MS.length) return false;
    goLighter();
    clearTimeout(timer.current);
    timer.current = setTimeout(enter, COMEBACK_MS[tries.current++]);
    return true;
  }, [onPhone, leave, enter, goLighter]);
  const onChoke = useCallback(() => {
    if (!lighter.current) return goLighter();
    if (!outForNow()) rememberChoke();
  }, [goLighter, outForNow]);

  return useMemo(() => ({ light, onChoke, onLost: () => void outForNow() }), [light, onChoke, outForNow]);
}
