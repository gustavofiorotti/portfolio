import { useTranslations } from "next-intl";
import "./far-call.css";

/** Bobby's words from far off in the dark, once, right after the landing (core/call.ts says when). */
export function FarCall({ on }: { on: boolean }) {
  const t = useTranslations("game");
  return (
    <p className="game-call" data-on={on}>
      {t("call")}
      <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
        <path d="M0 0H10L11 7Z" />
        <path className="is-rim" d="M0 .5L11 7L10 .5" />
      </svg>
    </p>
  );
}
