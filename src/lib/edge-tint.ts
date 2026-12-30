import { useEffect } from "react";

const EDGE_MS = 150; // two frames were enough on the simulator; the rest is margin for a busy phone

let covered = false; // something has covered the whole screen since the page loaded

/** For whatever covers the whole screen (menu, résumé, game): from then on Safari keeps a color for both edges. */
export function useCoversScreen(open: boolean) {
  useEffect(() => {
    if (open) covered = true;
  }, [open]);
}

/**
 * Safari tints its bars from what is fixed at the edges of the screen and keeps that color after
 * it is gone; theme-color does not overrule it. After a theme switch the kept color is the old
 * theme's: a strip of the new background, there for a moment, makes Safari read the edge again.
 * Measured on iOS 27: 1 px is ignored, 4 px works only sometimes, 8 px and up always did.
 *
 * A strip has a price: an edge that had no color gets one, and the page, which used to show behind
 * the bar, ends in an opaque band there (the switch on Bobby's bulb did that). So an edge gets a strip only
 * when it may hold an old color: both once something covered the screen, and the top also on a
 * scrolled page, where Safari sometimes keeps a color by itself.
 */
export function retintEdges() {
  document.querySelectorAll(".edge-tint").forEach((e) => e.remove());
  const sides = covered ? ["top", "bottom"] : window.scrollY > 0 ? ["top"] : [];
  if (!sides.length) return;
  const strips = sides.map((side) => {
    const strip = document.createElement("div");
    strip.className = `edge-tint edge-tint-${side}`;
    strip.setAttribute("aria-hidden", "true");
    return strip;
  });
  document.body.append(...strips);
  requestAnimationFrame(() => setTimeout(() => strips.forEach((e) => e.remove()), EDGE_MS));
}
