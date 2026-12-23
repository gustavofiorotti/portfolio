"use client";
import { useEffect, useRef } from "react";
import { lightButton } from "./button-light";
import "./button-light.css";

/**
 * The light of a button (button-light.ts): put it as a child of the button or link itself.
 * - `border`: the button has a 1 px border, which the light covers too.
 * - `click`: only the red wave on the click (the header's topics already have their glass pill).
 */
export function ButtonLight({ border, click }: { border?: boolean; click?: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  const red = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const button = root.current?.parentElement;
    if (button && red.current) return lightButton(button, red.current);
  }, []);
  return (
    <span ref={root} className="btn-light" data-border={border || undefined} data-click={click || undefined} aria-hidden="true">
      <span className="btn-light-spot" />
      <span ref={red} className="btn-light-red">
        <span className="btn-light-wave" />
      </span>
    </span>
  );
}
