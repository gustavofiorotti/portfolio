"use client";
import type { CSSProperties, Ref } from "react";
import type { Spot } from "../core/types";

export type Corner = { gufi: Spot; name: { x: number; y: number; font: string; spacing: string; text: string } | null };

/** The header's corner as it is on the screen: his logo, and the name beside it where it shows. */
export function headerCorner(): Corner | null {
  const r = document.querySelector(".brand-logo")?.getBoundingClientRect();
  if (!r || r.width === 0) return null;
  const el = document.querySelector<HTMLElement>(".brand-logo + span");
  const n = el?.getBoundingClientRect();
  const css = el && getComputedStyle(el);
  return {
    gufi: { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width },
    name: el && n && css && n.width > 0 ? { x: n.left, y: n.top + n.height / 2, font: css.font, spacing: css.letterSpacing, text: el.textContent ?? "" } : null,
  };
}

/**
 * All the light that is left: a small pool in the header's corner, over him and the site's name. It
 * goes with him when he leaves, and the corner goes dark behind him (`movePool`).
 */
export function Pool({ corner, drawn, gone, ref }: { corner: Corner; drawn: boolean; gone: boolean; ref: Ref<HTMLDivElement> }) {
  const { gufi, name } = corner;
  return (
    <div ref={ref} className="game-pool" data-drawn={drawn} data-gone={gone} aria-hidden="true" style={{ "--x": `${gufi.x}px`, "--y": `${gufi.y}px`, "--r": `${gufi.size * 2.6}px` } as CSSProperties}>
      <i />
      {name && <span style={{ left: name.x, top: name.y, font: name.font, letterSpacing: name.spacing }}>{name.text}</span>}
    </div>
  );
}

/** Takes the light to where he is now; the name fades as he moves away from it. */
export function movePool(el: HTMLElement | null, from: Spot, now: Spot) {
  if (!el) return;
  const away = Math.hypot(now.x - from.x, now.y - from.y);
  el.style.setProperty("--x", `${now.x}px`);
  el.style.setProperty("--y", `${now.y}px`);
  el.style.setProperty("--r", `${now.size * 2.6}px`);
  el.style.setProperty("--name", String(Math.max(0, 1 - away / 90)));
}
