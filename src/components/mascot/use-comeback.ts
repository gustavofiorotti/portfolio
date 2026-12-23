"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { note } from "./meter";
import { rememberChoke } from "./phone";

/** Tries again after this long; one entry per try. */
export const COMEBACK_MS = [6000, 20000];

/**
 * Phones that cannot keep up: he first gets lighter (one pixel per point), and if that is not enough
 * he leaves for the visit, once: coming and going looked like a bug. A lost 3D context (the system
 * takes it back when memory is short) is a hiccup, and he comes back from it a little later.
 */
export function useComeback({ onPhone, leave, wait, enter }: { onPhone: boolean; leave: () => void; wait: () => void; enter: () => void }) {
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
  const onLost = useCallback(() => {
    leave();
    note("lost");
    if (!onPhone || tries.current >= COMEBACK_MS.length) return;
    wait();
    goLighter();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => (note("back"), enter()), COMEBACK_MS[tries.current++]);
  }, [onPhone, leave, wait, enter, goLighter]);
  const onChoke = useCallback(() => {
    if (!lighter.current) return goLighter();
    note("out");
    leave();
    rememberChoke();
  }, [goLighter, leave]);

  return useMemo(() => ({ light, onChoke, onLost }), [light, onChoke, onLost]);
}
