"use client";
import { useTranslations } from "next-intl";
import { KEYBOARD, TOUCH, type Mark } from "./commands";
import { useMedia } from "./useMedia";

const SIGNS: Record<string, string> = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Escape: "Esc", Enter: "Enter" };
const MARKS: Record<Mark, string> = {
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  up: "M5 15l7-7 7 7",
  pause: "M9 6v12M15 6v12",
  sound: "M4 9.5v5h3.2L12 18.5v-13L7.2 9.5zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4",
};

/** Everything he can be told to do, for the hands there are: keys, or fingers where the game draws its buttons. */
export function Controls() {
  const t = useTranslations("game");
  const touch = useMedia("(pointer: coarse)");
  return (
    <dl className="game-controls">
      {(touch ? TOUCH : KEYBOARD).map(({ does, keys, marks, how }) => (
        <div key={does}>
          <dt>{t(does)}</dt>
          <dd>
            {keys?.map((k) => <kbd key={k}>{k === "Space" ? t("space") : (SIGNS[k] ?? k.replace("Key", ""))}</kbd>)}
            {marks?.map((m) => (
              <svg key={m} role="img" aria-label={t(`mark.${m}`)} viewBox="0 0 24 24" width="30" height="30"><path d={MARKS[m]} /></svg>
            ))}
            {how && <span>{t(how)}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
