"use client";
import { useEffect, useRef, type MutableRefObject } from "react";
import type { Phone } from "./phone";
import { touchGrab } from "./touch-grab";
import type { Throw } from "./throw";
import type { Layout } from "./ViewRig";

/**
 * Where a finger can touch Bobby on a phone: a round, invisible spot over him (the canvas itself
 * never takes touches). It follows him while he is out, so he can be caught again.
 */
export function BobbyPad({ phone, th, layout, still }: {
  phone: Phone;
  th: MutableRefObject<Throw>;
  layout: MutableRefObject<Layout>;
  still: boolean;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const size = Math.round(phone.ppu * 2.4);

  useEffect(() => {
    const el = pad.current;
    if (!el || still) return; // less motion: taps and petting only, as on the desktop
    const { ppu } = phone;
    let raf = 0;
    const follow = () => {
      const f = th.current;
      el.style.transform = `translate(${f.x * ppu}px, ${-f.y * ppu}px)`;
      raf = f.mode === "home" ? 0 : requestAnimationFrame(follow);
    };
    const stop = touchGrab(el, {
      th: () => th.current,
      at: (x, y) => [x / ppu - (layout.current.rootX - 0.45), -y / ppu - (layout.current.rootY + 0.05)],
      over: (x, y) => {
        const r = el.getBoundingClientRect();
        return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < size * 0.62;
      },
      onLift: () => {
        document.documentElement.dataset.bobbyDrag = "";
        cancelAnimationFrame(raf);
        follow();
      },
      onDrop: () => delete document.documentElement.dataset.bobbyDrag,
    });
    return () => {
      stop();
      cancelAnimationFrame(raf);
    };
  }, [phone, th, layout, still, size]);

  return <div ref={pad} className="bobby-pad" style={{ width: size, height: size, margin: -size / 2 }} />;
}
