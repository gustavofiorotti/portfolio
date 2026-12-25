"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Hint } from "../core/lesson";

const ARROWS: Record<Hint, string> = { left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6", jump: "M6 15l6-6 6 6" };
const LETTERS: Record<Hint, string> = { left: "A", right: "D", jump: "W" };
export const DOES = { left: "doLeft", right: "doRight", jump: "jump" } as const;

function Keys({ hint, on }: { hint: Hint; on: boolean }) {
  const t = useTranslations("game");
  return (
    <div className="game-lesson" role="img" aria-label={t(`${hint}Hint`)} aria-hidden={!on} data-shown={on}>
      <div>
        {hint === "jump" && (
          <kbd className="is-space">
            <svg viewBox="0 0 48 12" width="48" height="12"><path d="M4 2v6h40V2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </kbd>
        )}
        <kbd><svg viewBox="0 0 24 24" width="18" height="18"><path d={ARROWS[hint]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></kbd>
        <kbd>{LETTERS[hint]}</kbd>
      </div>
      <span>{t(DOES[hint])}</span>
    </div>
  );
}

/**
 * The first screen's lesson (core/lesson.ts): the keys that do each thing, and what they do. Stays
 * mounted once shown, so each fades away as softly as it came. The jump takes the place of the walk.
 */
export function KeyHint({ hints }: { hints: Hint[] }) {
  const [seen, setSeen] = useState<Hint[]>([]);
  const fresh = hints.filter((h) => !seen.includes(h));
  if (fresh.length) setSeen([...seen, ...fresh]);
  const walk = (["left", "right"] as const).filter((h) => seen.includes(h));
  return (
    <>
      {walk.length > 0 && <div className="game-keys">{walk.map((h) => <Keys key={h} hint={h} on={hints.includes(h)} />)}</div>}
      {seen.includes("jump") && <div className="game-keys is-jump"><Keys hint="jump" on={hints.includes("jump")} /></div>}
    </>
  );
}
