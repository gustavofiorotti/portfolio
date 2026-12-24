"use client";
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";

type Props = { onContinue: () => void; onBack: () => void; onExit: () => void };

/** The keys the game takes for itself: in a menu they belong to the buttons. */
export const keepKeys = (e: KeyboardEvent) => {
  if (e.code === "Space" || e.code === "Enter") e.stopPropagation();
};

export function PauseMenu({ onContinue, onBack, onExit }: Props) {
  const t = useTranslations("game");
  const root = useRef<HTMLDivElement>(null);
  // before it is seen: a key pressed right away must find the button
  useLayoutEffect(() => root.current?.querySelector("button")?.focus({ preventScroll: true }), []);

  const onKeyDown = (e: KeyboardEvent) => {
    keepKeys(e);
    const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    const all = [...root.current!.querySelectorAll("button")];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(at + by + all.length) % all.length].focus();
  };
  return (
    <div ref={root} className="game-screen" role="dialog" aria-modal="true" aria-label={t("paused")} onKeyDown={onKeyDown}>
      <button type="button" className="game-button is-main" onClick={onContinue}>{t("continue")}</button>
      <button type="button" className="game-button" onClick={onBack}>{t("back")}</button>
      <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
    </div>
  );
}
