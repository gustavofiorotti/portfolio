"use client";
import { useRef, useState, type ReactNode } from "react";
import { MorphIcon, MORPHS } from "./MorphIcon";

/** External link whose icon morphs while it is hovered or keyboard-focused (e.g. ↗ → "go"). */
export function MorphLink({ href, className, morph, iconFirst, iconSize, iconStroke, children }: {
  href: string;
  className: string;
  morph: keyof typeof MORPHS;
  iconFirst?: boolean;
  iconSize?: number;
  iconStroke?: number;
  children: ReactNode;
}) {
  const [on, setOn] = useState(false);
  // a tap also fires mouseenter afterwards (compatibility events) and would leave the icon stuck:
  // only a mouse morphs it (the pointer events come first and tell which it was)
  const pointerType = useRef("mouse");
  const icon = <MorphIcon {...MORPHS[morph]} active={on} size={iconSize ?? (morph === "arrow" ? 13 : 14)} strokeWidth={iconStroke ?? (morph === "arrow" ? 2.4 : 2.2)} />;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={className}
      onPointerEnter={(e) => (pointerType.current = e.pointerType)}
      onMouseEnter={() => pointerType.current === "mouse" && setOn(true)}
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
