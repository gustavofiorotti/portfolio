import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { DOWN, FLIP_NOW, SLOP, UP, angleOf, dragAngle, shouldFlip, swept, velocity, type Sample } from "./switch-drag";

/** The spring back to rest: a soft overshoot, short enough to feel attached to the finger. */
const SPRING = "transform 0.42s cubic-bezier(0.3, 1.35, 0.5, 1)";

type Options = {
  switchBox: RefObject<HTMLElement | null>;
  lit: boolean;
  reduce: boolean;
  /** The switch's click: turns the light on (or off, when lit). */
  press: () => void;
  /** Bobby's hand is out or the 4 is falling: the switch ignores the visitor. */
  isBusy: () => boolean;
  /** The dark veil draws the switch's LED: keep it awake while the rocker moves. */
  wake: () => void;
};

type Drag = { id: number; yDown: number; y0: number; from: number; angle: number; moved: boolean; litAtStart: boolean; samples: Sample[] };

/**
 * The switch as a lever (switch-drag.ts): besides a click, the visitor can hold its rocker and push
 * it up, 1:1 with the pointer and springy at both ends. Released far enough up, or flicked up, it
 * turns the light on like the click; otherwise it springs back. Dragging down only flexes it. One
 * pointer at a time, and it can be caught again mid-spring. Returns the button's handlers.
 */
export function useSwitchDrag({ switchBox, lit, reduce, press, isBusy, wake }: Options) {
  const drag = useRef<Drag | null>(null);
  // the click that follows a drag, or a press begun while busy, is not a click
  const dragged = useRef(false);
  const rocker = () => switchBox.current?.querySelector<HTMLElement>(".mascot-rocker") ?? null;

  const end = (e: PointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.drag;
    if (!d.moved) return;
    // the release itself is the last sample: a drag that stopped before letting go is no flick
    d.samples.push({ y: e.clientY, t: performance.now() });
    const el = rocker();
    const flip = !cancel && !isBusy() && !d.litAtStart && shouldFlip({ lit, swept: swept(e.clientY - d.yDown), vy: velocity(d.samples) });
    if (el) {
      // back to the CSS rest angle: the new one if the light comes on
      el.style.transition = reduce ? "none" : SPRING;
      el.style.transform = "";
      // the raised half of the switch's state; React sets it again if the light comes on
      el.dataset.on = String(!lit);
      const settle = () => {
        if (!drag.current) el.style.transition = "";
      };
      el.addEventListener("transitionend", settle, { once: true });
      window.setTimeout(settle, 500);
    }
    if (flip) press();
    wake();
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    // a press begun while Bobby's hand is out or the 4 falls is ignored, even if let go after
    dragged.current = isBusy();
    if (dragged.current) return;
    const el = rocker();
    if (!el) return;
    const rest = lit ? UP : DOWN;
    drag.current = { id: e.pointerId, yDown: e.clientY, y0: e.clientY, from: rest, angle: rest, moved: false, litAtStart: lit, samples: [{ y: e.clientY, t: performance.now() }] };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.samples.push({ y: e.clientY, t: performance.now() });
    if (d.samples.length > 12) d.samples.shift();
    const el = rocker();
    if (!el) return;
    if (!d.moved) {
      if (Math.abs(e.clientY - d.y0) < SLOP) return;
      // past the slop it is a drag: it starts here, so the rocker doesn't jump by the slop
      d.moved = true;
      dragged.current = true;
      d.y0 = e.clientY;
      // from where the rocker is now, even mid-spring or pressed in, so grabbing it never jumps
      d.from = angleOf(getComputedStyle(el).transform, d.from);
      e.currentTarget.dataset.drag = "";
      el.style.transition = "none";
    }
    d.angle = dragAngle(d.from, e.clientY - d.y0);
    el.style.transform = `rotateX(${d.angle.toFixed(2)}deg)`;
    // pushed most of the way: on at once, as if let go here
    if (!d.litAtStart && !lit && !isBusy() && swept(e.clientY - d.yDown) >= FLIP_NOW) {
      end(e, false);
      return;
    }
    // past the middle the other half is the raised one (its shading and the LED follow it)
    el.dataset.on = String(d.angle > 0);
    wake();
  };

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    // Enter and Space (detail 0) always press; a pointer's click after a drag doesn't
    if (e.detail !== 0 && dragged.current) {
      dragged.current = false;
      return;
    }
    press();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => end(e, false),
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => end(e, true),
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => end(e, true),
    onClick,
  };
}
