const SETTLE_MS = 1600;
/** After the viewport changed, once Safari is done with it, and again for a slow phone. */
const NUDGES_MS = [300, 1100];

/**
 * When the game goes under the notch and back (GameGate changes the viewport), Safari leaves the page
 * scrolled sideways by the width of the notch, and a bare strip on the other side. Now and then it even
 * stays so while it says it is at 0: only a scroll that really moves puts it straight. Returns the way back.
 */
function keepStraight(): () => void {
  const to = (top: number) => window.scrollTo({ left: 0, top, behavior: "instant" });
  const nudge = () => {
    const y = window.scrollY;
    to(y > 0 ? y - 1 : y + 1);
    requestAnimationFrame(() => to(y));
  };
  let timers: ReturnType<typeof setTimeout>[] = [];
  const straighten = () => {
    if (window.scrollX) to(window.scrollY);
    timers.forEach(clearTimeout);
    timers = NUDGES_MS.map((ms) => setTimeout(nudge, ms));
  };
  window.addEventListener("resize", straighten);
  // the viewport goes back only after the game is gone
  return () => void setTimeout(() => window.removeEventListener("resize", straighten), SETTLE_MS);
}

/**
 * Keeps the page under the game out of reach: no Tab, no search, no scroll. Everything beside `root`
 * and its ancestors turns inert, and ⌘K / Ctrl K never gets to the menu. Returns the way back.
 */
export function holdPage(root: HTMLElement): () => void {
  const html = document.documentElement;
  const overflow = html.style.overflow;
  html.style.overflow = "hidden";
  const letGo = keepStraight();
  const held: Element[] = [];
  for (let el: Element = root; el !== document.body && el.parentElement; el = el.parentElement) {
    for (const other of el.parentElement.children) {
      if (other === el || other.hasAttribute("inert")) continue;
      other.setAttribute("inert", "");
      held.push(other);
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener("keydown", onKey, true);
  return () => {
    letGo();
    window.removeEventListener("keydown", onKey, true);
    held.forEach((el) => el.removeAttribute("inert"));
    html.style.overflow = overflow;
  };
}
