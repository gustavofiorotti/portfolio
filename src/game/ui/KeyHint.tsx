"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Hint } from "./useGame";

const LEFT = "M15 6l-6 6 6 6", RIGHT = "M9 6l6 6-6 6", UP = "M6 15l6-6 6 6";

function Key({ does, hint, arrow, letter }: { does: "walk" | "jump"; hint: Hint; arrow?: string; letter?: string }) {
  return (
    <kbd data-on={does === hint}>
      {arrow ? <svg viewBox="0 0 24 24" width="16" height="16"><path d={arrow} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : letter}
    </kbd>
  );
}

/**
 * The keys, drawn: no sentence on the screen, the label is for screen readers. All that work are
 * there, the ones he needs now brighter. Stays mounted, so it can fade away as softly as it came.
 */
export function KeyHint({ hint }: { hint: Hint }) {
  const t = useTranslations("game");
  const [last, setLast] = useState<Hint>(null);
  if (hint && hint !== last) setLast(hint);
  const shown = hint ?? last;
  if (!shown) return null;
  return (
    <div className="game-keys" role="img" aria-label={t(shown === "walk" ? "walkHint" : "jumpHint")} aria-hidden={!hint} data-shown={hint !== null}>
      <div className="game-cross">
        <Key does="jump" hint={shown} arrow={UP} />
        <Key does="walk" hint={shown} arrow={LEFT} />
        <Key does="walk" hint={shown} arrow={RIGHT} />
      </div>
      <div className="game-cross">
        <Key does="jump" hint={shown} letter="W" />
        <Key does="walk" hint={shown} letter="A" />
        <Key does="walk" hint={shown} letter="D" />
      </div>
      <kbd className="is-space" data-on={shown === "jump"}>
        <svg viewBox="0 0 48 12" width="48" height="12"><path d="M4 2v6h40V2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </kbd>
    </div>
  );
}
