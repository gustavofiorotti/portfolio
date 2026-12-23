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
// a slow stroke may not have left the slop when the hold is due: it is one if the finger was still
// travelling just before (about 12 px/s), however little. A finger that rolled as it landed is not
const LATELY = 200; // ms
const DRIFT = 2.5; // px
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
  let trail: { at: number; x: number; y: number }[] = [];

  const finger = (list: TouchList) => Array.from(list).find((t) => t.identifier === id);
  const become = (next: Phase) => {
    phase = next;
    onPhase(next);
  };

  const travelling = () => {
    const since = Date.now() - LATELY;
    const from = trail.findLast((p) => p.at <= since) ?? trail[0];
    return Math.hypot(x - from.x, y - from.y) > DRIFT;
  };
  const pick = () => {
    if (travelling()) return become("stroke");
    if (th().mode === "running" || !over(x, y)) return;
    lift(th(), ...at(x, y), ABOVE);
    become("lifted");
  };
  const start = (e: TouchEvent) => {
    // the touch is ours from the start. Without this Chrome keeps the first 15 px of a move to
    // itself, and a slow stroke looked like a still finger. It also costs the click: see end()
    if (e.cancelable) e.preventDefault();
    if (id !== null) return;
    const t = e.changedTouches[0];
    id = t.identifier;
    x0 = x = t.clientX;
    y0 = y = t.clientY;
    trail = [{ at: Date.now(), x, y }];
    become("down");
    if (canLift) timer = setTimeout(pick, HOLD_MS);
  };
  const go = (e: TouchEvent) => {
    const t = finger(e.changedTouches);
    if (!t) return;
    x = t.clientX;
    y = t.clientY;
    if (e.cancelable) e.preventDefault();
    if (phase === "down") {
      trail.push({ at: Date.now(), x, y });
      if (Math.hypot(x - x0, y - y0) < SLOP) return; // still a tap or a hold
      clearTimeout(timer);
      become("stroke");
    }
    if (phase === "lifted") move(th(), ...at(x, y), 0);
  };
  const drop = () => {
    clearTimeout(timer);
    if (phase === "lifted") release(th(), 0);
    id = null;
    if (phase !== "idle") become("idle");
  };
  const end = (e: TouchEvent) => {
    if (!finger(e.changedTouches)) return;
    const tap = phase === "down" && e.type === "touchend";
    drop();
    // the poke, for the scene (and for whatever on the page waits for a tap)
    if (tap) pad.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  };
  // does nothing, but has to be there: Chrome moves a touch near the edge of something that takes no
  // clicks to a clickable neighbour (the card behind him), and the page scrolled or the card opened
  const clickable = () => {};
  const menu = (e: Event) => e.preventDefault(); // Android's long press

  pad.addEventListener("touchstart", start, { passive: false });
  pad.addEventListener("touchmove", go, { passive: false });
  pad.addEventListener("touchend", end);
  pad.addEventListener("touchcancel", end);
  pad.addEventListener("click", clickable);
  pad.addEventListener("contextmenu", menu);
  return () => {
    drop();
    pad.removeEventListener("touchstart", start);
    pad.removeEventListener("touchmove", go);
    pad.removeEventListener("touchend", end);
    pad.removeEventListener("touchcancel", end);
    pad.removeEventListener("click", clickable);
    pad.removeEventListener("contextmenu", menu);
  };
}
