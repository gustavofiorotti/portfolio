"use client";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { useTranslations } from "next-intl";
import type { Hint } from "../core/lesson";
import type { Presses } from "../input/presses";
import { DOES } from "./KeyHint";
import { createSteer, type Way } from "./steer";

function Arrow({ turn }: { turn: number }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={{ rotate: `${turn}deg` }}>
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * On-screen buttons, only for touch: directions under the left thumb, jump under the right one. Each
 * thumb has a whole corner of the screen, much bigger than the drawing: nobody looks at the buttons.
 */
export function TouchPad({ presses, hints, lit = true }: { presses: RefObject<Presses>; hints: Hint[]; /** There is light enough to draw them over. */ lit?: boolean }) {
  const t = useTranslations("game");
  const arrows = useRef<HTMLDivElement>(null);
  const [steer] = useState(createSteer);
  const [way, setWay] = useState<Way | null>(null);
  const [jumping, setJumping] = useState<number | null>(null);

  // it leaves the screen with fingers still on it (pause, the end): nothing may stay pressed
  useEffect(() => {
    const now = presses.current;
    return () => now.release();
  }, [presses]);

  const go = (next: Way | null) => {
    presses.current.set("left", next === "left");
    presses.current.set("right", next === "right");
    setWay(next);
  };
  const offset = (e: PointerEvent) => {
    const box = arrows.current!.getBoundingClientRect();
    return e.clientX - (box.left + box.width / 2);
  };
  const lift = (e: PointerEvent) => go(steer.up(e.pointerId));
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== jumping) return;
    presses.current.set("jump", false);
    setJumping(null);
  };
  return (
    <div className="game-pad" data-lit={lit} onContextMenu={(e) => e.preventDefault()}>
      <div
        className="game-thumb"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          go(steer.down(e.pointerId, offset(e)));
        }}
        onPointerMove={(e) => go(steer.move(e.pointerId, offset(e)))}
        onPointerUp={lift}
        onPointerCancel={lift}
        onLostPointerCapture={lift}
      >
        <div ref={arrows} className="game-arrows">
          <button type="button" tabIndex={-1} className="game-key" data-on={way === "left"} data-hint={hints.includes("left") ? t(DOES.left) : undefined} aria-label={t("left")}><Arrow turn={0} /></button>
          <button type="button" tabIndex={-1} className="game-key" data-on={way === "right"} data-hint={hints.includes("right") ? t(DOES.right) : undefined} aria-label={t("right")}><Arrow turn={180} /></button>
        </div>
      </div>
      <div
        className="game-thumb is-right"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          presses.current.set("jump", true);
          setJumping(e.pointerId);
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
      >
        <button type="button" tabIndex={-1} className="game-key" data-on={jumping !== null} data-hint={hints.includes("jump") ? t(DOES.jump) : undefined} aria-label={t("jump")}><Arrow turn={90} /></button>
      </div>
    </div>
  );
}
