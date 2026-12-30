/** What a visitor does to move the page: from the first of these on, the scroll is theirs. */
const TAKES_OVER = ["wheel", "touchstart", "keydown", "mousedown", "pointerdown"] as const;
/** By then the page has made its own jumps. Dragging the scrollbar says nothing in some browsers: without
 * an end, all that comes into view would count as already there. ms after the page has loaded. */
const SETTLED = 2500;

/**
 * The visitor may arrive in the middle of the page: a link to a section, a reload, the browser's Back.
 * Calls `look` now and every time the page moves by itself (the jump to the anchor, the scroll put
 * back), until the visitor touches it or it has settled. Returns how to stop.
 */
export function whileArriving(look: () => void): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  look();
  for (const type of ["scroll", "resize", "load"]) addEventListener(type, look, { signal, passive: true });
  for (const type of TAKES_OVER) addEventListener(type, () => stop.abort(), { signal, passive: true, capture: true });
  let timer = 0;
  const settle = () => void (timer = window.setTimeout(() => stop.abort(), SETTLED));
  if (document.readyState === "complete") settle();
  else addEventListener("load", settle, { signal, once: true });
  signal.addEventListener("abort", () => clearTimeout(timer));
  return () => stop.abort();
}

const onScreen = (r: DOMRect) => r.top < innerHeight && r.bottom > 0;

/**
 * The rise of the sections with the scroll (.reveal, sections.css), only for what the visitor scrolls
 * to: whatever is on the screen when they arrive is there already, whole (data-here). Once it leaves
 * by the bottom it rises like the rest. Until this runs, or without it, nothing is see-through.
 */
export function startReveals(): () => void {
  const all = [...document.querySelectorAll<HTMLElement>(".reveal")];
  const stop = whileArriving(() => {
    for (const el of all) if (onScreen(el.getBoundingClientRect())) el.dataset.here = "";
  });
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (!e.isIntersecting && e.boundingClientRect.top >= innerHeight) delete (e.target as HTMLElement).dataset.here;
  });
  all.forEach((el) => io.observe(el));
  document.documentElement.dataset.reveals = "";
  return () => {
    stop();
    io.disconnect();
    delete document.documentElement.dataset.reveals;
  };
}
