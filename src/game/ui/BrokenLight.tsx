"use client";
import { useEffect, type CSSProperties } from "react";
import { ripSeconds, switchPose } from "./rip";

export type BrokenSpot = { x: number; y: number; glass: boolean; /** No 3D: the page draws the breaking itself. */ plain: boolean };

/** Where the light is on this page: the bulb in Bobby's hand on phones, the wall switch on desktops. */
export function lightSpot(): BrokenSpot | null {
  for (const [selector, glass] of [[".bobby-bulb", true], [".mascot-switch", false]] as const) {
    const r = document.querySelector(selector)?.getBoundingClientRect();
    if (r && r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 + (glass ? 45 : 0), glass, plain: !document.querySelector(".mascot-canvas, .bobby-canvas canvas") }; // the bulb breaks where the hand ends, lower
  }
  return null;
}

// fixed on purpose: angle (deg), distance (px), size (px), spin (deg)
const PIECES = [[-160, 74, 9, 210], [-128, 96, 6, -160], [-104, 60, 11, 120], [-82, 104, 7, -240], [-58, 78, 10, 180], [-34, 92, 6, -130], [-12, 58, 8, 260], [-146, 48, 5, 90], [-70, 52, 5, -200]];

/** What is left where the light was: glass flying off the bulb, or two bare wires spitting where the switch hung. */
export function BrokenLight({ x, y, glass }: Omit<BrokenSpot, "plain">) {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".mascot-switch");
    if (glass || !el) return;
    let frame = requestAnimationFrame(function follow() {
      const p = switchPose(Math.max(0, ripSeconds()));
      // the separate properties add to the transform that puts it on the wall
      el.style.translate = `${p.x}px ${p.y}px`;
      el.style.rotate = `${p.turn}deg`;
      frame = requestAnimationFrame(follow);
    });
    return () => {
      cancelAnimationFrame(frame);
      el.style.translate = el.style.rotate = "";
    };
  }, [glass]);
  return (
    <div className="game-broken" data-glass={glass} aria-hidden="true" style={{ left: x, top: y }}>
      {!glass && (
        <svg className="game-wires" width="60" height="92" viewBox="0 0 60 92">
          <rect x="16" y="26" width="28" height="40" rx="6" />
          <path d="M26 30c-2 12 5 15 1 27M35 30c4 9-3 14 3 23" />
        </svg>
      )}
      {PIECES.map(([angle, far, size, spin], i) => {
        const a = (angle * Math.PI) / 180;
        const style = { "--dx": `${Math.cos(a) * far}px`, "--dy": `${Math.sin(a) * far}px`, "--spin": `${spin}deg`, "--late": `${(i % 3) * 30}ms`, width: size, height: glass ? size * 1.3 : 2.5 };
        return <i key={i} style={style as CSSProperties} />;
      })}
      <b />
    </div>
  );
}
