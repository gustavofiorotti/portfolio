"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { SoundButton } from "../audio/SoundButton";
import type { Spot } from "../core/types";
import { JOURNEY } from "../levels/journey";
import "./game.css";
import { holdPage } from "./hold-page";
import { readProgress } from "./progress";
import { TouchPad } from "./TouchPad";
import { useGame, type GameStatus } from "./useGame";

type Props = {
  dark: boolean;
  checkpoint: number;
  from: Spot | null;
  /** False: getting ready behind the page, unseen. */
  running: boolean;
  /** The opening is over: the keys work. */
  ready: boolean;
  onPlace: () => void;
  onMove: (gufi: Spot) => void;
  onLand: () => void;
  onExit: () => void;
};

/** The keys, drawn: no sentence on the screen, the label is for screen readers. */
function KeyHint({ kind, label }: { kind: "walk" | "jump"; label: string }) {
  return (
    <div className="game-keys" role="img" aria-label={label}>
      {kind === "walk" ? ["M15 6l-6 6 6 6", "M9 6l6 6-6 6"].map((d) => (
        <kbd key={d}><svg viewBox="0 0 24 24" width="16" height="16"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></kbd>
      )) : <kbd className="is-space" />}
    </div>
  );
}

/** The game, over the whole home page. Esc or the button goes back to it. */
export default function GameOverlay({ dark, checkpoint, from, running, ready, onPlace, onMove, onLand, onExit }: Props) {
  const t = useTranslations("game");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<GameStatus>({ moved: false, tokens: 0, ended: false, hint: null, paused: false });
  const [saved] = useState(() => dark && (readProgress()?.checkpoint ?? JOURNEY.checkpoints[0].id) !== JOURNEY.checkpoints[0].id);
  const { touch, controls } = useGame(canvas, { dark, checkpoint, from, running, ready, onPlace, onMove, onLand, onStatus: setStatus, onFail: onExit });

  useEffect(() => {
    if (!running) return;
    const before = document.activeElement;
    const release = holdPage(root.current!);
    root.current!.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onExit();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      release();
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [running, onExit]);

  // a button that goes away with the focus on it would leave the keys with nobody
  const then = (act?: () => void) => () => {
    act?.();
    root.current?.focus();
  };
  const total = JOURNEY.tokens.length;
  return (
    <div ref={root} className="game" role="dialog" aria-modal="true" aria-label={t("title")} tabIndex={-1} data-waiting={!running || undefined} data-lenis-prevent>
      <canvas ref={canvas} className="game-canvas" aria-hidden="true" />
      <div className="game-words">
        <div role="status">
          {status.ended && <p>{t("end")}</p>}
          {status.ended && status.tokens > 0 && <p className="game-aside">{status.tokens === total ? t("dinnerAll") : t("dinner", { tokens: status.tokens })}</p>}
        </div>
        {status.ended && (
          <div className="game-choices">
            <button type="button" className="game-button is-main" onClick={then(() => controls.current?.again())}>{t("again")}</button>
            <button type="button" className="game-button" onClick={onExit}>{t("leave")}</button>
          </div>
        )}
        {saved && ready && !status.moved && (
          <button type="button" className="game-button" onClick={then(() => controls.current?.resume())}>{t("resume")}</button>
        )}
      </div>
      {ready && status.hint && <KeyHint kind={status.hint} label={t(status.hint === "walk" ? "walkHint" : "jumpHint")} />}
      {/* while he is still flying in, there is only him in the dark */}
      {ready && <p className="game-turn">{t("turn")}</p>}
      {ready && !status.ended && <TouchPad presses={touch} />}
      <div className="game-corner">
        {ready && status.moved && !status.ended && (
          <button type="button" className="game-button is-icon" aria-label={t("back")} title={t("back")} onClick={then(() => controls.current?.back())}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {ready && <SoundButton />}
        {!status.ended && <button type="button" className="game-button" onClick={onExit}>{t("exit")}</button>}
      </div>
    </div>
  );
}
