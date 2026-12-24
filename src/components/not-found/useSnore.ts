import { useCallback, useEffect, useRef } from "react";
import { ambient, hush } from "@/lib/sound";

/** All dark for this long: Bobby is asleep. */
export const ASLEEP_MS = 12_000;
/** From one snore to the next, as on the home page (sleep.ts). */
export const BREATH_MS = 4500;

/**
 * Bobby snoring in the dark of the 404, only heard. Any light wakes him: the room's (`lit`), or the
 * flashlight, which the scene tells by calling the returned function with it on (true) or off.
 */
export function useSnore(lit: boolean) {
  const timer = useRef(0);

  const stir = useCallback((light: boolean) => {
    clearTimeout(timer.current);
    hush("snore");
    if (light) return;
    const breathe = () => {
      ambient("snore");
      timer.current = window.setTimeout(breathe, BREATH_MS);
    };
    timer.current = window.setTimeout(breathe, ASLEEP_MS);
  }, []);

  useEffect(() => {
    stir(lit);
    return () => clearTimeout(timer.current);
  }, [lit, stir]);

  return stir;
}
