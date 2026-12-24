"use client";
import { useTranslations } from "next-intl";
import { keepKeys } from "./PauseMenu";

type Props = { tokens: number; total: number; onAgain: () => void; onExit: () => void };

/** The biscuit he finds on the way, from its 3D measures (kibble, in render/props.ts), times 100. */
const BONE = "M-10.2-7.5H10.2A9.8 9.8 0 1 1 26.3 0 9.8 9.8 0 1 1 10.2 7.5H-10.2A9.8 9.8 0 1 1-26.3 0 9.8 9.8 0 1 1-10.2-7.5Z";

function Biscuit({ found }: { found: boolean }) {
  return (
    <svg viewBox="-32-19 64 38" data-on={found} aria-hidden="true">
      <path d={BONE} />
      {found && [-8.5, 0, 8.5].map((x) => <circle key={x} cx={x} r="2.2" />)}
    </svg>
  );
}

/**
 * What is left on the screen once they are together. The scene says it all, so there is no sentence:
 * a row of biscuits, whole the ones he brought and only drawn the ones he missed, and the two ways out. Screen readers hear what happened.
 */
export function EndScreen({ tokens, total, onAgain, onExit }: Props) {
  const t = useTranslations("game");
  return (
    <div className="game-end" onKeyDown={keepKeys}>
      <p className="sr-only" role="status">{t("end")} {tokens === total ? t("dinnerAll") : t("dinner", { tokens })}</p>
      <div className="game-found" role="img" aria-label={t("found", { tokens, total })}>
        {Array.from({ length: total }, (_, i) => <Biscuit key={i} found={i < tokens} />)}
      </div>
      <div className="game-choices">
        <button type="button" className="game-button is-main" onClick={onAgain}>{t("again")}</button>
        <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
      </div>
    </div>
  );
}
