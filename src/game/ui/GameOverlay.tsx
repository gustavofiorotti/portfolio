"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FIRST_LEVEL } from "../levels/first";
import "./game.css";
import { holdPage } from "./hold-page";
import { TouchPad } from "./TouchPad";
import { useGame, type GameStatus } from "./useGame";

type Props = {
  dark: boolean;
  checkpoint: number;
  /** The opening is over: the canvas shows and the keys work. */
  ready: boolean;
  onPlace: (gufi: { x: number; y: number; size: number }) => void;
  onExit: () => void;
};

/** The game, over the whole home page. Esc or the button goes back to it. */
export default function GameOverlay({ dark, checkpoint, ready, onPlace, onExit }: Props) {
  const t = useTranslations("game");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<GameStatus>({ lit: !dark, tokens: 0, ended: false });
  const touch = useGame(canvas, { dark, checkpoint, ready, onPlace, onStatus: setStatus });

  useEffect(() => {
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
  }, [onExit]);

  const total = FIRST_LEVEL.tokens.length;
  return (
    <div ref={root} className="game" role="dialog" aria-modal="true" aria-label={t("title")} tabIndex={-1} data-lenis-prevent>
      <canvas ref={canvas} className="game-canvas" data-ready={ready} aria-hidden="true" />
      <p className="game-hint" role="status">
        {status.ended ? t("end", { tokens: status.tokens, total }) : status.lit || !ready ? "" : (
          <>
            <span className="game-with-keys">{t("lightKeys")}</span>
            <span className="game-with-touch">{t("lightTouch")}</span>
          </>
        )}
      </p>
      {/* while he is still flying in, there is only him in the dark */}
      {ready && <p className="game-turn">{t("turn")}</p>}
      {ready && <TouchPad input={touch} />}
      {/* never focused by the space bar in the middle of a jump: Tab still reaches it */}
      <button type="button" className="game-exit" onClick={onExit}>{t("exit")}</button>
    </div>
  );
}
