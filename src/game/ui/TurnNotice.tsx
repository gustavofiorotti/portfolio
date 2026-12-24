"use client";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { keepKeys } from "./PauseMenu";

const UPRIGHT = "(pointer: coarse) and (orientation: portrait)";
const subscribe = (l: () => void) => {
  const query = window.matchMedia(UPRIGHT);
  query.addEventListener("change", l);
  return () => query.removeEventListener("change", l);
};
/** A phone held upright: the game fits, but little of the way ahead does. */
export const useUpright = () => useSyncExternalStore(subscribe, () => window.matchMedia(UPRIGHT).matches, () => false);

/** The game waits behind it. Turning the phone is enough; whoever has the rotation locked can stay. */
export function TurnNotice({ onStay }: { onStay: () => void }) {
  const t = useTranslations("game");
  return (
    <div className="game-screen" onKeyDown={keepKeys}>
      <svg className="game-phone" viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
        <rect x="19" y="8" width="26" height="48" rx="6" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M28 14h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <p role="status">{t("turn")}</p>
      <button type="button" className="game-button" onClick={onStay}>{t("stay")}</button>
    </div>
  );
}
