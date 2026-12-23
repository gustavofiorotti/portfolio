"use client";
import { useEffect, useRef } from "react";
import { lightButton } from "./button-light";
import "./button-light.css";

/**
 * The light of a button (button-light.ts): put it as a child of the button or link itself.
 * - `border`: the button has a 1 px border, which the light covers too.
 * - `off`: neither light nor wave for now (the header's gus.poke.site at the top, where it is not a button yet).
 *   Still mounted: a wave under way fades instead of being cut.
 */
export function ButtonLight({ border, off }: { border?: boolean; off?: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  const wave = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const button = root.current?.parentElement;
    if (button && wave.current) return lightButton(button, wave.current);
  }, []);
  return (
    <span ref={root} className="btn-light" data-border={border || undefined} data-off={off || undefined} aria-hidden="true">
      <span className="btn-light-spot" />
      <span ref={wave} className="btn-light-wave" />
    </span>
  );
}
