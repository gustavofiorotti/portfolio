"use client";
import { useState, type ReactNode } from "react";
import { MorphIcon, MORPHS } from "./MorphIcon";

/** External link whose icon morphs while it is hovered or keyboard-focused (e.g. ↗ → "go"). */
export function MorphLink({ href, className, morph, iconFirst, children }: { href: string; className: string; morph: keyof typeof MORPHS; iconFirst?: boolean; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const icon = <MorphIcon {...MORPHS[morph]} active={on} size={morph === "arrow" ? 13 : 14} strokeWidth={morph === "arrow" ? 2.4 : 2.2} />;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={className}
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(true)}
      onBlur={() => setOn(false)}
    >
      {iconFirst && icon}
      {children}
      {!iconFirst && icon}
    </a>
  );
}
