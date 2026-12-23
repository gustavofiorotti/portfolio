// Touch on Bobby, on a phone. The page must keep scrolling even when the finger lands on him, so
// each touch is read before it is taken:
//   a tap                          → a poke (the scene's own click)
//   straight up or down            → the page scrolls
//   side to side over him          → petting (the scene's own pointer moves)
//   side to side and out of him,
//   or holding him for a moment    → he is picked up; from then on he follows the finger, and
//                                    letting go throws him
import { lift, move, release, type Throw } from "./throw";

export const HOLD_MS = 240; // less, and a stroke that starts slowly turned into a grab
const SLOP = 8; // px before a touch has a direction
/** units he hangs above the finger, so the hand does not cover him */
const ABOVE = 1.6;

type Opts = {
  th: () => Throw;
  /** screen px → his offset from home (toOffset) */
  at: (x: number, y: number) => [number, number];
  /** whether the point is still over him */
  over: (x: number, y: number) => boolean;
  onLift: () => void;
  onDrop: () => void;
};

export function touchGrab(pad: HTMLElement, { th, at, over, onLift, onDrop }: Opts): () => void {
  let id: number | null = null;
  let x0 = 0;
  let y0 = 0;
  let x = 0;
  let y = 0;
  let phase: "idle" | "down" | "stroke" | "lifted" = "idle";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let swallow = false; // the click that may follow a drag is not a poke

  const finger = (list: TouchList) => Array.from(list).find((t) => t.identifier === id);

  const pick = () => {
    clearTimeout(timer);
    if (th().mode === "running") return;
    phase = "lifted";
    swallow = true;
    const [px, py] = at(x, y);
    lift(th(), px, py, ABOVE);
    onLift();
  };
  const start = (e: TouchEvent) => {
    if (id !== null) return;
    const t = e.changedTouches[0];
    id = t.identifier;
    x0 = x = t.clientX;
    y0 = y = t.clientY;
    phase = "down";
    swallow = false;
    timer = setTimeout(pick, HOLD_MS);
  };
  const go = (e: TouchEvent) => {
    const t = finger(e.changedTouches);
    if (!t || phase === "idle") return;
    x = t.clientX;
    y = t.clientY;
    if (phase === "down") {
      const dx = Math.abs(x - x0), dy = Math.abs(y - y0);
      if (Math.max(dx, dy) < SLOP) return;
      clearTimeout(timer);
      if (dy >= dx) {
        phase = "idle"; // the page's
        return;
      }
      phase = "stroke";
    }
    if (e.cancelable) e.preventDefault(); // ours from here on: the page stays put
    if (phase === "stroke" && !over(x, y)) pick();
    if (phase === "lifted") move(th(), ...at(x, y), 0);
  };
  const end = (e: TouchEvent) => {
    if (!finger(e.changedTouches)) return;
    clearTimeout(timer);
    if (phase === "lifted") {
      release(th(), 0);
      onDrop();
    }
    id = null;
    phase = "idle";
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
    clearTimeout(timer);
    if (phase === "lifted") {
      release(th(), 0);
      onDrop();
    }
    pad.removeEventListener("touchstart", start);
    pad.removeEventListener("touchmove", go);
    pad.removeEventListener("touchend", end);
    pad.removeEventListener("touchcancel", end);
    pad.removeEventListener("click", click);
    pad.removeEventListener("contextmenu", menu);
  };
}
