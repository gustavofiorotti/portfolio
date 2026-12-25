"use client";
import { useTranslations } from "next-intl";
import { keepKeys } from "./PauseMenu";

type Props = { tokens: number; total: number; onAgain: () => void; onExit: () => void };

/**
 * The token as it is in the game: a star of eight arms, thin at the heart and round at the tip. Same
 * measures as ARM and ARMS in render/props.ts, copied so that this drawing does not need three.
 */
const ARM = [[0.034, 0.16], [0.045, 0.45], [0.064, 0.82], [0.06, 0.93], [0.035, 0.985], [0, 1]];
const ARMS = 8;
const SIDE = [...ARM.map(([x, y]) => [-x, y]), ...ARM.slice(0, -1).reverse()];
const STAR = `M${Array.from({ length: ARMS }, (_, i) => {
  const a = (i / ARMS) * Math.PI * 2;
  return SIDE.map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), x * Math.sin(a) - y * Math.cos(a)].map((v) => (v * 20).toFixed(2)).join(" "));
}).flat().join("L")}Z`;

function Token({ found }: { found: boolean }) {
  return <svg viewBox="-22 -22 44 44" width="23" height="23" data-on={found} aria-hidden="true"><path d={STAR} /></svg>;
}

/**
 * What is left on the screen once they are together. The scene says it all, so there is no sentence:
 * a row of tokens, lit the ones he brought and only drawn the ones he missed, and the two ways out. Screen readers hear what happened.
 */
export function EndScreen({ tokens, total, onAgain, onExit }: Props) {
  const t = useTranslations("game");
  return (
    <div className="game-end" onKeyDown={keepKeys}>
      <p className="sr-only" role="status">{t("end")} {tokens === total ? t("dinnerAll") : t("dinner", { tokens })}</p>
      <div className="game-found" role="img" aria-label={t("found", { tokens, total })}>
        {Array.from({ length: total }, (_, i) => <Token key={i} found={i < tokens} />)}
      </div>
      <div className="game-choices">
        <button type="button" className="game-button is-main" onClick={onAgain}>{t("again")}</button>
        <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
      </div>
    </div>
  );
}
