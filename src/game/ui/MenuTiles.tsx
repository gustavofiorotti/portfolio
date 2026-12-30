import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/** What each choice looks like, from the approved prototype (24×24, drawn with the text's colour). */
const SYMBOLS = {
  continue: <path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2Z" fill="currentColor" />,
  back: (
    <>
      <path d="M4 5v5h5" />
      <path d="M4.6 10A8 8 0 1 1 4 13.5" />
      <circle cx="12" cy="12.5" r="1.9" fill="currentColor" stroke="none" />
    </>
  ),
  controls: (
    <>
      <path d="M7.6 7h8.8c2.4 0 3.9 1.4 4.4 3.8l1 4.7c.4 2-.8 3.2-2.2 3.2-1.1 0-1.8-.6-2.5-1.6l-1-1.5H7.9l-1 1.5c-.7 1-1.4 1.6-2.5 1.6-1.4 0-2.6-1.2-2.2-3.2l1-4.7C3.7 8.4 5.2 7 7.6 7Z" />
      <path d="M8.2 9.5v3.4M6.5 11.2h3.4" />
      <circle cx="15" cy="12.2" r=".75" fill="currentColor" stroke="none" />
      <circle cx="17.2" cy="10.2" r=".75" fill="currentColor" stroke="none" />
    </>
  ),
  leave: (
    <>
      <path d="M13 4H6.5C5.7 4 5 4.7 5 5.5v13c0 .8.7 1.5 1.5 1.5H13" />
      <path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

type Choice = keyof typeof SYMBOLS;

/** The pause's choices, side by side: each a tile with the symbol of what it does over its name. */
export function MenuTiles({ onChoose }: { onChoose: Record<Choice, () => void> }) {
  const t = useTranslations("game");
  return (
    <div className="game-tiles">
      {(Object.keys(SYMBOLS) as Choice[]).map((choice) => (
        <button key={choice} type="button" className="game-tile" data-choice={choice} onClick={onChoose[choice]}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{SYMBOLS[choice]}</svg>
          <span>{t(choice)}</span>
        </button>
      ))}
    </div>
  );
}
