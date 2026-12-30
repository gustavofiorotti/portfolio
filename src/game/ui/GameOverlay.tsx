"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { SoundButton } from "../audio/SoundButton";
import type { Spot } from "../core/types";
import { JOURNEY } from "../levels/journey";
import { EndScreen } from "./EndScreen";
import { FarCall } from "./FarCall";
import "./game.css";
import { holdPage } from "./hold-page";
import { hopHome } from "./home";
import { headerCorner } from "./Pool";
import { KeyHint } from "./KeyHint";
import { keepKeys, PauseMenu } from "./PauseMenu";
import { readProgress } from "./progress";
import { TouchPad } from "./TouchPad";
import { TurnNotice, useUpright } from "./TurnNotice";
import { useGame, type GameStatus } from "./useGame";

type Props = {
  dark: boolean;
  checkpoint: number;
  from: Spot | null;
  /** The opening: where the light was, for him to go and see. */
  light: { x: number; y: number; glass?: boolean } | null;
  /** False: getting ready behind the page, unseen. */
  running: boolean;
  /** The opening is over: the keys work. */
  ready: boolean;
  onPlace: () => void;
  onMove: (gufi: Spot, seconds: number) => void;
  onLand: () => void;
  onExit: () => void;
};

/** The game, over the whole home page. Esc pauses it; from the pause, or before it starts, one goes back. */
export default function GameOverlay({ dark, checkpoint, from, light, running, ready, onPlace, onMove, onLand, onExit }: Props) {
  const t = useTranslations("game");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<GameStatus>({ moved: false, tokens: 0, ended: false, hints: [], paused: false, stranded: false, checkpoint, leaving: null, lit: !dark, calling: false });
  const [saved] = useState(() => dark && (readProgress()?.checkpoint ?? JOURNEY.checkpoints[0].id) !== JOURNEY.checkpoints[0].id);
  // on a slow machine the picture takes a while: no controls over plain black
  const [drawn, setDrawn] = useState(false);
  const place = () => {
    setDrawn(true);
    onPlace();
  };
  const { touch, controls } = useGame(canvas, { dark, checkpoint, from, light, running, ready, onPlace: place, onMove, onLand, onStatus: setStatus, onFail: onExit, onHome: onExit });

  const upright = useUpright();
  const [stay, setStay] = useState(false);
  const live = running && ready && drawn && !status.leaving;
  const turning = live && upright && !stay && !status.ended;
  const pausable = live && !status.ended && !turning;

  useEffect(() => {
    if (!running) return;
    const before = document.activeElement;
    const release = holdPage(root.current!);
    root.current!.focus();
    return () => {
      release();
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [running]);

  // the page lights up under him: Bobby hops back to his place as it does
  const lit = status.leaving === "lit";
  useEffect(() => { if (lit) hopHome(); }, [lit]);

  /** Out through the scene of the way back; at once for who asked for less motion, or with no logo to go to. */
  const leave = () => {
    const corner = headerCorner()?.gufi;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!corner || corner.y < 0 || still || !controls.current) return onExit();
    controls.current.pause(false);
    controls.current.leave(corner);
  };

  // before the screen is painted: an Esc pressed as the pause shows up must pause, not leave
  useLayoutEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyP" ? !pausable || e.metaKey || e.ctrlKey : e.key !== "Escape") return;
      if (e.repeat) return;
      if (!pausable) return onExit();
      controls.current?.pause(!status.paused);
      root.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, onExit, pausable, status.paused, controls]);

  // turning the phone is the answer: the game goes on by itself
  useEffect(() => {
    if (!turning) return;
    const game = controls.current;
    game?.pause(true);
    return () => game?.pause(false);
  }, [turning, controls]);

  // the end has no pause menu: whoever left the tab there finds the scene going on
  const stuck = status.paused && status.ended;
  useEffect(() => { if (stuck) controls.current?.pause(false); }, [stuck, controls]);

  // a button that goes away with the focus on it would leave the keys with nobody
  const then = (act?: () => void) => () => {
    act?.();
    root.current?.focus();
  };
  const pause = (on: boolean) => controls.current?.pause(on);
  const menu = status.paused && pausable;
  const playing = pausable && !status.paused;
  return (
    <div ref={root} className="game" role="dialog" aria-modal="true" aria-label={t("title")} tabIndex={-1} data-waiting={!running || undefined} data-leaving={status.leaving ?? undefined} data-lenis-prevent>
      <canvas ref={canvas} className="game-canvas" aria-hidden="true" />
      {status.leaving && <div className="game-iris" aria-hidden="true" />}
      {/* out of production: the number that brings anyone back to this place, by ?jogo=N */}
      {process.env.BOBBY_METER && live && <p className="game-mark" aria-hidden="true">Tela {status.checkpoint}</p>}
      {dark && <FarCall on={playing && status.calling} />}
      <KeyHint hints={playing ? status.hints : []} />
      {playing && <TouchPad presses={touch} hints={status.hints} lit={status.lit} />}
      {playing && saved && !status.moved && (
        <div className="game-words" onKeyDown={keepKeys}>
          <button type="button" className="game-button" onClick={then(() => controls.current?.resume())}>{t("resume")}</button>
        </div>
      )}
      {/* the box he needed stayed behind, up where he cannot see it from */}
      {playing && status.stranded && (
        <div className="game-words" role="status" onKeyDown={keepKeys}>
          <button type="button" className="game-button is-back" onClick={then(() => controls.current?.back())}>{t("back")} <kbd aria-hidden="true">R</kbd></button>
        </div>
      )}
      {turning && <TurnNotice onStay={then(() => setStay(true))} />}
      {menu && (
        <PauseMenu
          onContinue={then(() => pause(false))}
          onBack={then(() => { controls.current?.back(); pause(false); })}
          onExit={leave}
        />
      )}
      {status.ended && !status.leaving && (
        <EndScreen tokens={status.tokens} total={JOURNEY.tokens.length} onAgain={then(() => controls.current?.again())} onExit={leave} />
      )}
      {/* a click leaves the focus with the game, or with its menu, or the next Space would press the button again */}
      <div className="game-corner" onKeyDown={keepKeys} onClick={(e) => e.detail > 0 && (root.current?.querySelector<HTMLElement>(".game-screen") ?? root.current)?.focus()}>
        {playing && (
          <button type="button" className="game-button is-icon" aria-label={t("pause")} title={t("pause")} onClick={() => pause(true)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M9 6v12M15 6v12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {/* while it loads, he is still flying in or the phone is upright, there is no pause to leave from */}
        {(!live || turning) && !status.leaving && <button type="button" className="game-button" onClick={onExit}>{t("exit")}</button>}
        {live && <SoundButton />}
      </div>
    </div>
  );
}
