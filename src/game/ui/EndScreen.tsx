"use client";
import { useTranslations } from "next-intl";
import { keepKeys } from "./PauseMenu";

type Props = { tokens: number; total: number; onAgain: () => void; onExit: () => void };

/**
 * What is left on the screen once they are together. The scene says it all, so there is no sentence:
 * a row of dots, the ones he brought lit, and the two ways out. Screen readers hear what happened.
 */
export function EndScreen({ tokens, total, onAgain, onExit }: Props) {
  const t = useTranslations("game");
  return (
    <div className="game-end" onKeyDown={keepKeys}>
      <p className="sr-only" role="status">{t("end")} {tokens === total ? t("dinnerAll") : t("dinner", { tokens })}</p>
      <div className="game-found" role="img" aria-label={t("found", { tokens, total })}>
        {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < tokens} />)}
      </div>
      <div className="game-choices">
        <button type="button" className="game-button is-main" onClick={onAgain}>{t("again")}</button>
        <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
      </div>
    </div>
  );
}
