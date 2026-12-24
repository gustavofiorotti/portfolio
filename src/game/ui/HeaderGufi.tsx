"use client";
import type { CSSProperties } from "react";
import type { Spot } from "../core/types";

type Props = {
  from: Spot;
  /** Where the light is breaking, from him: a unit vector. */
  towards: { x: number; y: number };
};

/** As big as it takes to read his face. */
const pop = (size: number) => Math.max(1.7, 84 / size);
/** How big and where the fright leaves him (opening.css ends there): the game's own takes over from it. */
export function startled({ x, y, size }: Spot): Spot {
  const grown = (size * (pop(size) - 1)) / 2;
  return { x: x + grown * 0.9, y: y + grown * 1.1, size: size * pop(size) * 0.9 };
}

/**
 * The header's Gufi while Bobby breaks the light: something moves over there, he looks, leans in to
 * see, and jumps when it comes off. In the dark he stays as big as that (a touch less: he
 * breathes out), where the game's canvas takes over with the 3D one. Timed with rip.ts, in opening.css.
 */
export function HeaderGufi({ from, towards }: Props) {
  const style = {
    left: from.x - from.size / 2, top: from.y - from.size / 2,
    "--to-x": towards.x, "--to-y": towards.y,
    "--pop": pop(from.size), "--size": `${from.size}px`,
  } as CSSProperties;
  return (
    <div className="game-logo" aria-hidden="true" style={style}>
      <svg width={from.size} height={from.size} viewBox="0 0 32 32">
        <image href="/brand/logo-3d.webp" x="-2.2" y="-2.2" width="36.4" height="36.4" />
        <g className="game-logo-eyes">
          <ellipse cx="12.6" cy="15" rx="2.5" ry="3.6" fill="#fafaf9" />
          <ellipse cx="19.4" cy="15" rx="2.5" ry="3.6" fill="#fafaf9" />
        </g>
      </svg>
    </div>
  );
}
