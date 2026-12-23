"use client";
import { useEffect, useState } from "react";

const BACK_PX = 110; // the dock has to be this far below the screen before he comes back

/**
 * Whether the closing scene (its dock, its Gufi) is on the screen: on phones he gets out of its way.
 * It starts when the dock comes up to the bottom edge and ends a good way further up, or the
 * browser's bar, which moves that edge, had him going in and out.
 */
export function useOverFooter(on: boolean): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const dock = on && document.querySelector(".contact-dock");
    if (!dock) return;
    const reached = (e: IntersectionObserverEntry) => e.isIntersecting || e.boundingClientRect.top < 0;
    const go = new IntersectionObserver(([e]) => reached(e) && setOver(true));
    const back = new IntersectionObserver(([e]) => !reached(e) && setOver(false), { rootMargin: `0px 0px ${BACK_PX}px 0px` });
    go.observe(dock);
    back.observe(dock);
    return () => {
      go.disconnect();
      back.disconnect();
    };
  }, [on]);
  return on && over;
}
