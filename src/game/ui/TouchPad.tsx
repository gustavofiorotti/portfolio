"use client";
import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import type { Input } from "../core/sim";
import type { Presses } from "../input/presses";

const ARROW = "M15 5l-7 7 7 7";

/** On-screen buttons, only for touch: directions under the left thumb, jump under the right one. */
export function TouchPad({ presses }: { presses: RefObject<Presses> }) {
  const t = useTranslations("game");
  const button = (key: keyof Input, label: string, turn: string) => {
    const set = (on: boolean) => () => presses.current.set(key, on);
    return (
      <button
        type="button"
        aria-label={label}
        className="game-key"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          presses.current.set(key, true);
        }}
        onPointerUp={set(false)}
        onPointerCancel={set(false)}
        onLostPointerCapture={set(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" style={{ transform: turn }}>
          <path d={ARROW} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  };
  return (
    <div className="game-pad">
      <div className="game-pad-side">
        {button("left", t("left"), "none")}
        {button("right", t("right"), "rotate(180deg)")}
      </div>
      {button("jump", t("jump"), "rotate(90deg)")}
    </div>
  );
}
