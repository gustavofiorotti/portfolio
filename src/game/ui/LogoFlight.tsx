"use client";
import { useEffect, useRef } from "react";
import { BrandLogo } from "@/components/header/BrandLogo";

export type Spot = { x: number; y: number; size: number };

const PUZZLED_MS = 1500; // looks around in the dark
const FLIGHT_MS = 1900;
const FADE_MS = 350;

/** Gufi leaves the header: alone in the dark he looks around, then floats down and grows into the game. */
export function LogoFlight({ from, to, onLand }: { from: Spot; to: Spot | null; onLand: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const land = useRef(onLand);
  useEffect(() => { land.current = onLand; });
  useEffect(() => {
    const node = el.current;
    if (!node || !to) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || typeof node.animate !== "function") {
      land.current();
      return;
    }
    const at = (k: number, lift: number, tilt: number) => {
      const x = (to.x - from.x) * k, y = (to.y - from.y) * k + lift;
      return `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${1 + (to.size / from.size - 1) * k ** 1.6})`;
    };
    // a small dip to gather himself, a long soft fall, a light bounce at the end
    const fly = node.animate(
      [
        { transform: at(0, 0, 0), easing: "ease-in-out" },
        { transform: at(0, -5, -8), offset: 0.14, easing: "cubic-bezier(.45,.05,.4,1)" },
        { transform: at(1, 0, 5), offset: 0.8, easing: "ease-out" },
        { transform: at(1, -14, 0), offset: 0.89, easing: "ease-in" },
        { transform: at(1, 0, 0) },
      ],
      { duration: FLIGHT_MS, delay: PUZZLED_MS, fill: "both" },
    );
    let fade: Animation | undefined;
    fly.onfinish = () => {
      land.current();
      fade = node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" });
    };
    return () => {
      fly.cancel();
      fade?.cancel();
    };
  }, [from, to]);
  return (
    <div ref={el} className="game-logo" aria-hidden="true" style={{ left: from.x - from.size / 2, top: from.y - from.size / 2 }}>
      <BrandLogo size={from.size} />
    </div>
  );
}
