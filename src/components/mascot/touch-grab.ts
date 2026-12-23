// Touch on Bobby, on a phone. A finger that lands on him is his until it lifts: the page never
// scrolls with it (touch-action: none in phone.css, and preventDefault here). What the touch means
// is decided once, and stays that way until every finger is off:
//   lifted before moving           → a poke (the scene's own click)
//   it moved, in any direction     → petting (the scene's own pointer moves), however long it lasts
//                                    and wherever it goes
//   it stayed still for a moment   → he is picked up, follows the finger, and letting go throws him
import { lift, move, release, type Throw } from "./throw";

export const HOLD_MS = 420; // less, and a stroke that starts slowly turned into a grab
const SLOP = 7; // px a still finger may tremble
/** units he hangs above the finger, so the hand does not cover him */
const ABOVE = 1.6;

export type Phase = "idle" | "down" | "stroke" | "lifted";
type Opts = {
  th: () => Throw;
  /** screen px → his offset from home (toOffset) */
  at: (x: number, y: number) => [number, number];
  /** whether the point is still over him: in the air he may have flown on */
  over: (x: number, y: number) => boolean;
  /** what the touch is now, each time that changes */
  onPhase: (phase: Phase) => void;
  /** false with reduced motion: taps and petting only */
  canLift: boolean;
};

export function touchGrab(pad: HTMLElement, { th, at, over, onPhase, canLift }: Opts): () => void {
  let id: number | null = null;
  let x0 = 0;
  let y0 = 0;
  let x = 0;
  let y = 0;
  let phase: Phase = "idle";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let swallow = false; // the click that may follow a drag or a stroke is not a poke

  const finger = (list: TouchList) => Array.from(list).find((t) => t.identifier === id);
  const become = (next: Phase) => {
    phase = next;
    onPhase(next);
  };

  const pick = () => {
    if (th().mode === "running" || !over(x, y)) return;
    swallow = true;
    lift(th(), ...at(x, y), ABOVE);
    become("lifted");
  };
  const start = (e: TouchEvent) => {
    if (id !== null) return;
    const t = e.changedTouches[0];
    id = t.identifier;
    x0 = x = t.clientX;
    y0 = y = t.clientY;
    swallow = false;
    become("down");
    if (canLift) timer = setTimeout(pick, HOLD_MS);
  };
  const go = (e: TouchEvent) => {
    const t = finger(e.changedTouches);
    if (!t) return;
    x = t.clientX;
    y = t.clientY;
    if (phase === "down") {
      if (Math.hypot(x - x0, y - y0) < SLOP) return; // still a tap or a hold
      clearTimeout(timer);
      swallow = true;
      become("stroke");
    }
    if (e.cancelable) e.preventDefault();
    if (phase === "lifted") move(th(), ...at(x, y), 0);
  };
  const drop = () => {
    clearTimeout(timer);
    if (phase === "lifted") release(th(), 0);
    id = null;
    if (phase !== "idle") become("idle");
  };
  const end = (e: TouchEvent) => {
    if (finger(e.changedTouches)) drop();
  };
  const click = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const menu = (e: Event) => e.preventDefault(); // Android's long press

  pad.addEventListener("touchstart", start, { passive: true });
  pad.addEventListener("touchmove", go, { passive: false });
  pad.addEventListener("touchend", end);
  pad.addEventListener("touchcancel", end);
  pad.addEventListener("click", click);
  pad.addEventListener("contextmenu", menu);
  return () => {
    drop();
    pad.removeEventListener("touchstart", start);
    pad.removeEventListener("touchmove", go);
    pad.removeEventListener("touchend", end);
    pad.removeEventListener("touchcancel", end);
    pad.removeEventListener("click", click);
    pad.removeEventListener("contextmenu", menu);
  };
}
