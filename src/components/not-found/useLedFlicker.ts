import { useEffect, useState, type RefObject } from "react";
import { FALLEN_LEVEL, type Fallen } from "./bobby-slam";
import { ambient } from "@/lib/sound";
import { DARK_LEVEL, DIGITS, planBurst } from "./led-flicker";

/**
 * The faulty LED sign (led-flicker.ts): one digit at a time drops out or browns out while the others
 * hold, written to the root as --l0…--l2. Never with the room lit or with reduced motion; once the
 * last 4 has fallen it stays all but dark and only the other two fail. Each fault buzzes like a bad
 * neon tube. Also Bobby's blinking.
 */
export function useLedFlicker(root: RefObject<HTMLElement | null>, { lit, reduce, fallen }: { lit: boolean; reduce: boolean; fallen: Fallen | null }) {
  const [blink, setBlink] = useState(false);
  const working = fallen ? DIGITS - 1 : DIGITS;

  useEffect(() => {
    const setLed = (digit: number, level: number) => root.current?.style.setProperty(`--l${digit}`, level.toFixed(3));
    const steady = () => {
      for (let i = 0; i < DIGITS; i++) setLed(i, fallen && i === DIGITS - 1 ? FALLEN_LEVEL : 1);
    };
    steady();
    if (lit || reduce) return;
    let t = 0;
    let burst = planBurst(Math.random, working);
    let i = 0;
    const next = () => {
      if (i >= burst.steps.length) {
        burst = planBurst(Math.random, working);
        i = 0;
      }
      // the last step is the quiet hold until the next fault
      if (i === 0) ambient("neon", burst.steps.slice(0, -1).reduce((ms, s) => ms + s.ms, 0) / 1000);
      const step = burst.steps[i++];
      setLed(burst.digit, step.level);
      if (step.level < 0.8) ambient("led", step.level < DARK_LEVEL ? 1 : 0.4);
      t = window.setTimeout(next, step.ms);
    };
    t = window.setTimeout(next, 900);
    return () => {
      clearTimeout(t);
      steady();
    };
  }, [lit, reduce, fallen, root, working]);

  useEffect(() => {
    if (reduce) return;
    let t = 0;
    let open = 0;
    const loop = () => {
      setBlink(true);
      open = window.setTimeout(() => setBlink(false), 150);
      t = window.setTimeout(loop, 2800 + Math.random() * 3000);
    };
    t = window.setTimeout(loop, 1800);
    return () => {
      clearTimeout(t);
      clearTimeout(open);
    };
  }, [reduce]);

  return blink;
}
