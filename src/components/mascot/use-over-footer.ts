"use client";
import { useEffect, useState } from "react";

/** Whether the closing scene (its dock, its Gufi) is on the screen: on phones he gets out of its way. */
export function useOverFooter(on: boolean): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const dock = on && document.querySelector(".contact-dock");
    if (!dock) return;
    // from the moment the dock comes up to the bottom edge, down to the end of the page
    const io = new IntersectionObserver(([e]) => setOver(e.isIntersecting || e.boundingClientRect.top < 0));
    io.observe(dock);
    return () => io.disconnect();
  }, [on]);
  return on && over;
}
