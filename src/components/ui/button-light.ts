// The light on the site's buttons: a soft spot that follows the mouse and, on the click, a red wave
// from the point that was pressed plus one beat of the button. Sizes, curves and times are the ones
// YouTube uses in its own buttons; the red is the site's.

const WAVE_EASE = "cubic-bezier(0.17, 0.17, 0.1, 1)";
const FADE_EASE = "cubic-bezier(0.25, 1, 0.5, 1)";
const FADE_MS = 2000; // eases out: three quarters gone in the first half second
const MIN_LIT_MS = 300; // a quick click still shows the wave
const BEAT_MS = 400;
const RED_IN_MS = 90;
// the text turns light, and back, when the red is about two thirds in: the point where dark and light
// ink read equally well over it, so it is never lost on a light button
const INK_IN_MS = 48;
const INK_OUT_MS = 200;
const INK = [{ color: "var(--on-accent)" }, { color: "var(--on-accent)" }];

/** Diameter (px) the wave grows to: it always covers the button from any point of it. */
export const waveSize = (width: number, height: number) => Math.max(width * 2, height * 8.5);
/** The wave keeps the same speed on any button: a bigger one takes longer. */
export const waveMs = (size: number) => (size / 408) * 1400;

type Point = { x: number; y: number };

/** Wires one button. `red` is the red layer inside it, with the wave in it. Returns the clean-up. */
export function lightButton(button: HTMLElement, red: HTMLElement): () => void {
  const wave = red.firstElementChild as HTMLElement;
  let growing: Animation | undefined;
  let bed: Animation | undefined;
  let ink: Animation | undefined;
  let litAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held = false; // the mouse is down: the wave stays until it is let go
  let finger = false; // the last pointer here was a finger: the mouse events that follow it are not a mouse
  let pressed = false; // the coming click belongs to a mouse press that already lit the wave
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const point = (e: MouseEvent): Point => {
    const r = button.getBoundingClientRect();
    // a click from the keyboard has no position: it starts at the middle
    if (e.detail === 0 && e.type === "click") return { x: r.width / 2, y: r.height / 2 };
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const light = ({ x, y }: Point) => {
    clearTimeout(timer);
    growing?.cancel();
    bed?.cancel();
    ink?.cancel();
    litAt = performance.now();
    button.dataset.pulse = "";
    const size = waveSize(button.offsetWidth, button.offsetHeight);
    wave.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    // less motion: the red comes and goes in place, nothing grows
    if (!calm()) growing = wave.animate?.([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: waveMs(size), fill: "forwards", easing: WAVE_EASE });
    bed = red.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: RED_IN_MS, fill: "forwards" });
    ink = button.animate?.(INK, { delay: INK_IN_MS, duration: 1, fill: "forwards" });
  };

  const fade = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      bed?.cancel();
      ink?.cancel();
      bed = red.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: FADE_EASE });
      ink = button.animate?.(INK, { duration: INK_OUT_MS });
      timer = setTimeout(() => delete button.dataset.pulse, FADE_MS / 2); // the red is gone by then
    }, Math.max(0, MIN_LIT_MS - (performance.now() - litAt)));
  };

  const beat = () => {
    if (calm()) return;
    // `scale`, not `transform`: it adds to whatever the button's own transform is doing
    button.animate?.(
      [
        { scale: 1, easing: "cubic-bezier(0.4, 0, 0, 1)" },
        { scale: 1.03, easing: "cubic-bezier(0.5, 0, 0.5, 1)", offset: 0.5 },
        { scale: 1 },
      ],
      { duration: BEAT_MS },
    );
  };

  const follow = (e: MouseEvent) => {
    // some embedded browsers send mouse events only, so both are heard
    if ("pointerType" in e) finger = e.pointerType === "touch";
    if (finger) return;
    button.dataset.lit = "";
    const { x, y } = point(e);
    button.style.setProperty("--light-x", `${x}px`);
    button.style.setProperty("--light-y", `${y}px`);
  };
  // the mouse lights on the press; a finger only on the tap, since its press may start a scroll
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    held = true;
    pressed = true;
    light(point(e));
  };
  const up = () => {
    if (!held) return;
    held = false;
    fade();
  };
  // let go outside: no click comes, so the next tap or key starts its own wave
  const leave = () => {
    delete button.dataset.lit;
    pressed = false;
    up();
  };
  const click = (e: MouseEvent) => {
    if (!pressed || e.detail === 0) light(point(e));
    pressed = false;
    beat();
    fade();
  };

  button.addEventListener("pointerover", follow);
  button.addEventListener("pointermove", follow);
  button.addEventListener("mousemove", follow);
  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerleave", leave);
  button.addEventListener("mouseleave", leave);
  button.addEventListener("click", click);
  window.addEventListener("pointerup", up);
  return () => {
    clearTimeout(timer);
    for (const a of [growing, bed, ink]) a?.cancel();
    delete button.dataset.pulse;
    delete button.dataset.lit;
    button.removeEventListener("pointerover", follow);
    button.removeEventListener("pointermove", follow);
    button.removeEventListener("mousemove", follow);
    button.removeEventListener("pointerdown", down);
    button.removeEventListener("pointerleave", leave);
    button.removeEventListener("mouseleave", leave);
    button.removeEventListener("click", click);
    window.removeEventListener("pointerup", up);
  };
}
