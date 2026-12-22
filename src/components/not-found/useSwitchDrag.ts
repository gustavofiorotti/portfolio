import { useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { DOWN, FLIP_NOW, SLOP, UP, angleOf, dragAngle, regrip, shouldFlip, swept, velocity, type Sample } from "./switch-drag";

/** The spring back to rest: a soft overshoot, short enough to feel attached to the finger. */
const SPRING = "transform 0.42s cubic-bezier(0.3, 1.35, 0.5, 1)";

type Options = {
  switchBox: RefObject<HTMLElement | null>;
  /** Whether the light is on right now, ahead of the render. */
  isLit: () => boolean;
  reduce: boolean;
  /** The switch's click: turns the light on (or off, when lit); `hold`: still held, Bobby waits. */
  press: (hold?: boolean) => void;
  /** The switch held since it turned the light on is let go: Bobby answers now. */
  release: () => void;
  /** Bobby's hand is out or the 4 is falling: the switch ignores the visitor. */
  isBusy: () => boolean;
  /** The dark veil draws the switch's LED: keep it awake while the rocker moves. */
  wake: () => void;
};

/**
 * One pointer on the rocker. A drag is a run of pulls, each towards the other state (`lit`: the light
 * is on, so this pull goes down); flipping the switch starts the next one.
 */
type Drag = {
  id: number;
  lit: boolean;
  /** The farthest the pointer went the other way in this pull: how far it has pulled counts from here. */
  yFrom: number;
  /** Where the pointer gripped the rocker, and the rocker's angle there. */
  y0: number;
  from: number;
  moved: boolean;
  samples: Sample[];
};

const restOf = (lit: boolean) => (lit ? UP : DOWN);
const pull = (lit: boolean, y: number) => ({ lit, yFrom: y, y0: y, from: restOf(lit), moved: false, samples: [{ y, t: performance.now() }] });

/**
 * The switch as a lever (switch-drag.ts): besides a click, the visitor can hold its rocker and push
 * it, 1:1 with the pointer and springy at both ends: up turns the light on, down turns it off, as many
 * times as they like without letting go. Let go short of that, it springs back. One pointer at a time,
 * and it can be caught again mid-spring. Returns the button's handlers.
 */
export function useSwitchDrag({ switchBox, isLit, reduce, press, release, isBusy, wake }: Options) {
  const drag = useRef<Drag | null>(null);
  // the click that follows a drag, or a press begun while busy, is not a click
  const dragged = useRef(false);
  const settling = useRef(0);
  const rocker = () => switchBox.current?.querySelector<HTMLElement>(".mascot-rocker") ?? null;

  // the rocker to its CSS rest angle for `on`, with the spring
  const settle = (el: HTMLElement | null, on: boolean) => {
    if (!el) return;
    el.style.transition = reduce ? "none" : SPRING;
    el.style.transform = "";
    // the raised half of that state, as React sets it when the light changes
    el.dataset.on = String(!on);
    window.clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      if (!drag.current?.moved) el.style.transition = "";
    }, 500);
  };

  const end = (e: PointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.drag;
    let flip = false;
    if (d.lit !== isLit()) {
      // Bobby turned the light off and the pointer never moved again: that pull is over, nothing flips,
      // and the click that follows even a press held still would turn it back on
      dragged.current = true;
      settle(rocker(), isLit());
    } else if (d.moved) {
      // the release itself is the last sample: a drag that stopped before letting go is no flick
      d.samples.push({ y: e.clientY, t: performance.now() });
      flip = !cancel && !isBusy() && shouldFlip({ lit: d.lit, swept: swept(e.clientY - d.yFrom, d.lit), vy: velocity(d.samples) });
      settle(rocker(), d.lit !== flip);
    }
    if (flip) press();
    // a light turned on and still held (nothing otherwise): let go, lost or cancelled is a release
    else release();
    wake();
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    // a press begun while Bobby's hand is out or the 4 falls is ignored, even if let go after
    dragged.current = isBusy();
    if (dragged.current || !rocker()) return;
    drag.current = { id: e.pointerId, ...pull(isLit(), e.clientY) };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const el = rocker();
    if (!d || d.id !== e.pointerId || !el) return;
    const y = e.clientY;
    // Bobby turned the light off meanwhile: the next pull starts from here, from the dark (and letting
    // go without one, after no more than a tremble, is not a click)
    if (d.lit !== isLit()) {
      dragged.current = true;
      Object.assign(d, pull(isLit(), y));
      delete e.currentTarget.dataset.drag;
      settle(el, isLit());
    }
    d.samples.push({ y, t: performance.now() });
    if (d.samples.length > 12) d.samples.shift();
    d.yFrom = d.lit ? Math.min(d.yFrom, y) : Math.max(d.yFrom, y);
    if (!d.moved) {
      // from where the pointer turned back once the switch has flipped (until then, from the press)
      if (Math.abs(y - (dragged.current ? d.yFrom : d.y0)) < SLOP) return;
      // past the slop it is a drag: it starts here, so the rocker doesn't jump by the slop
      d.moved = true;
      dragged.current = true;
      d.y0 = y;
      // from where the rocker is now, even mid-spring or pressed in, so grabbing it never jumps
      d.from = angleOf(getComputedStyle(el).transform, d.from);
      e.currentTarget.dataset.drag = "";
      el.style.transition = "none";
    }
    d.y0 = regrip(d.from, d.y0, y);
    const angle = dragAngle(d.from, y - d.y0);
    el.style.transform = `rotateX(${angle.toFixed(2)}deg)`;
    // pushed most of the way: it flips at once. A light turned on is held on (Bobby waiting) until
    // this pointer lets go, or pulls it off again
    if (!isBusy() && swept(y - d.yFrom, d.lit) >= FLIP_NOW) {
      const on = !d.lit;
      Object.assign(d, pull(on, y));
      delete e.currentTarget.dataset.drag;
      settle(el, on);
      press(on);
    } else {
      // past the middle the other half is the raised one (its shading and the LED follow it)
      el.dataset.on = String(angle > 0);
    }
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
