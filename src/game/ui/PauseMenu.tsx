"use client";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Controls } from "./Controls";

type Props = { onContinue: () => void; onBack: () => void; onExit: () => void };

/** The keys the game takes for itself: in a menu they belong to the buttons. */
export const keepKeys = (e: KeyboardEvent) => {
  if (e.code === "Space" || e.code === "Enter") e.stopPropagation();
};

export function PauseMenu({ onContinue, onBack, onExit }: Props) {
  const t = useTranslations("game");
  const root = useRef<HTMLDivElement>(null);
  /** null: the controls were never opened. */
  const [controls, setControls] = useState<boolean | null>(null);
  // before it is seen: a key pressed right away must find the button; back from the controls, the one that led there
  useLayoutEffect(() => root.current?.querySelector<HTMLElement>(controls === false ? "[data-controls]" : "button")?.focus({ preventScroll: true }), [controls]);

  const onKeyDown = (e: KeyboardEvent) => {
    keepKeys(e);
    if (controls && e.key === "Escape") {
      e.stopPropagation(); // one step back, not out of the pause
      return setControls(false);
    }
    const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    if (controls) return root.current!.querySelector(".game-controls")!.scrollBy?.({ top: by * 60 });
    const all = [...root.current!.querySelectorAll("button")];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(at + by + all.length) % all.length].focus();
  };
  if (controls) {
    return (
      // it takes the focus of a click beside the button, so that Esc still finds its way here
      <div ref={root} className="game-screen" role="dialog" aria-modal="true" aria-label={t("controls")} tabIndex={-1} onKeyDown={onKeyDown}>
        <h2>{t("controls")}</h2>
        <Controls />
        <button type="button" className="game-button" onClick={() => setControls(false)}>{t("toMenu")}</button>
      </div>
    );
  }
  return (
    <div ref={root} className="game-screen" role="dialog" aria-modal="true" aria-label={t("paused")} onKeyDown={onKeyDown}>
      <button type="button" className="game-button is-main" onClick={onContinue}>{t("continue")}</button>
      <button type="button" className="game-button" onClick={onBack}>{t("back")}</button>
      <button type="button" className="game-button" data-controls onClick={() => setControls(true)}>{t("controls")}</button>
      <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
    </div>
  );
}
