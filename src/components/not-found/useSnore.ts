import { useCallback, useEffect, useRef } from "react";
import { ambient, hush } from "@/lib/sound";

/** All dark for this long: Bobby is asleep. */
export const ASLEEP_MS = 12_000;
/** From one snore to the next, as on the home page (sleep.ts). */
export const BREATH_MS = 4500;

/**
 * Bobby snoring in the dark of the 404, only heard. Any light wakes him: the room's (`lit`), or the
 * flashlight (`beamOn`), whose every change the scene tells by calling the returned function. He only
 * falls asleep again with both of them off.
 */
export function useSnore(lit: boolean, beamOn: () => boolean) {
  const timer = useRef(0);
  const litRef = useRef(lit);

  const stir = useCallback(() => {
    clearTimeout(timer.current);
    hush("snore");
    if (litRef.current || beamOn()) return;
    const breathe = () => {
      ambient("snore");
      timer.current = window.setTimeout(breathe, BREATH_MS);
    };
    timer.current = window.setTimeout(breathe, ASLEEP_MS);
  }, [beamOn]);

  useEffect(() => {
    litRef.current = lit;
    stir();
    return () => clearTimeout(timer.current);
  }, [lit, stir]);

  return stir;
}
