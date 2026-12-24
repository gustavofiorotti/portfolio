"use client";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gameAudio } from "../audio";
import { SceneBoundary } from "@/components/mascot/stage-support";
import "./opening.css";
import type { Spot } from "../core/types";
import { fetchGame, gameArrived, needsTouch, whenTouched, setGamePhase, useGamePhase } from "./game-open";
import { HeaderGufi, startled } from "./HeaderGufi";
import { lightSpot, type LightSpot } from "./light-spot";
import { headerCorner, movePool, Pool, type Corner } from "./Pool";
import { moveRemains, Remains } from "./Remains";
import { BLOWS, BREAK_S } from "./rip";

// nothing of the game is downloaded until Bobby gets angry
const GameOverlay = dynamic(() => import("./GameOverlay"), { ssr: false });

const LOAD_MAX_MS = 14_000; // the game never came (no network): the light comes back
const READY_MAX_MS = 45_000; // it came, but this phone is slow: it is on its way, and there is a button to leave

/**
 * Opens the game over the home page: after Bobby breaks the light, or by address. ?jogo starts in the
 * dark; ?jogo=N starts lit at checkpoint N; ?jogo=abertura plays the opening (MascotStage).
 */
export function GameGate() {
  const phase = useGamePhase();
  const [checkpoint, setCheckpoint] = useState(0);
  /** The header's corner when the light broke; null: no opening, straight into the game. */
  const [corner, setCorner] = useState<Corner | null>(null);
  const [drawn, setDrawn] = useState(false);
  /** The opening was asked for by its address, and waits for a click to have sound. */
  const [asking, setAsking] = useState(false);
  const t = useTranslations("game");
  const pool = useRef<HTMLDivElement>(null);
  const remains = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState<LightSpot | null>(null);
  const [landed, setLanded] = useState(true);

  useEffect(() => {
    const value = new URLSearchParams(location.search).get("jogo");
    if (needsTouch()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
      setAsking(true);
      return whenTouched(() => setAsking(false));
    }
    if (value === null || value.startsWith("abertura")) return;
    setCheckpoint(Math.max(0, Math.floor(Number(value)) || 0));
    setGamePhase("open");
  }, []);

  useEffect(() => {
    if (phase !== "breaking") return;
    const here = headerCorner();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- measured at the moment the light breaks
    setCorner(here);
    setBroken(lightSpot());
    setLanded(!here);
    setCheckpoint(0);
    const html = document.documentElement;
    html.dataset.light = "broken";
    const bulb = lightSpot()?.glass ?? false;
    const timers = [
      ...BLOWS.map((at, i) => setTimeout(() => gameAudio.cue(i < 2 ? (bulb ? "clink" : "yank") : bulb ? "lamp" : "break"), at * 1000)),
      setTimeout(() => gameAudio.cue("startle"), (BLOWS[2] + 0.05) * 1000),
      setTimeout(() => gameAudio.cue("dark"), 3300),
      setTimeout(() => setGamePhase("open"), BREAK_S * 1000),
    ];
    return () => {
      timers.forEach(clearTimeout);
      delete html.dataset.light;
    };
  }, [phase]);

  const start = useMemo(() => corner && startled(corner.gufi), [corner]);
  const land = useCallback(() => {
    gameAudio.cue("land");
    setLanded(true);
  }, []);
  const place = useCallback(() => setDrawn(true), []);
  const light = broken;
  const move = useCallback((now: Spot, seconds: number) => {
    if (start) movePool(pool.current, start, now);
    moveRemains(remains.current, light, now, seconds);
  }, [start, light]);
  const exit = useCallback(() => {
    setGamePhase("idle");
    setCheckpoint(0);
    setCorner(null);
    setDrawn(false);
    setBroken(null);
    setLanded(true);
  }, []);

  // the dark stays until the game has drawn itself, or the page would flash lit while it loads
  const waiting = phase === "breaking" || (phase === "open" && !drawn);
  useEffect(() => {
    if (!waiting) return;
    fetchGame();
    let timer = setTimeout(() => {
      if (!gameArrived()) return exit();
      timer = setTimeout(exit, READY_MAX_MS - LOAD_MAX_MS);
    }, LOAD_MAX_MS);
    return () => clearTimeout(timer);
  }, [waiting, exit]);

  // on a phone on its side the game runs under the notch. Only once he has landed: the page's corner,
  // where the opening starts, must not move, and with the dark all around nobody sees it widen
  const wide = phase === "open" && landed && drawn;
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!wide || !meta) return;
    const before = meta.content.replace(/,\s*viewport-fit=\w+/, "");
    meta.content = `${before}, viewport-fit=cover`;
    return () => { meta.content = `${before}, viewport-fit=auto`; }; // said aloud: Safari keeps the last one it was told
  }, [wide]);

  const away = start && broken ? { x: broken.x - start.x, y: broken.y - start.y } : { x: 1, y: 0.6 };
  const far = Math.hypot(away.x, away.y) || 1;
  return (
    <>
      {asking && <button type="button" className="game-ask">{t("begin")}</button>}
      {waiting && <div className="game-blackout" aria-hidden="true" />}
      {/* it gets ready, unseen, as soon as Bobby blows up. The file did not download, or there is no
          WebGL: back to the page, which must survive it */}
      {phase !== "idle" && (
        <SceneBoundary onError={exit}>
          <GameOverlay dark={checkpoint === 0} checkpoint={checkpoint} from={start} light={light} running={phase === "open"} ready={landed && phase === "open"} onPlace={place} onMove={move} onLand={land} onExit={exit} />
        </SceneBoundary>
      )}
      {corner && (phase === "breaking" || phase === "open") && <Pool ref={pool} corner={{ ...corner, gufi: start! }} drawn={drawn} gone={landed} />}
      {light && corner && !landed && phase === "open" && <Remains ref={remains} at={light} />}
      {/* the 3D one takes over on the very spot, once the canvas has drawn him */}
      {corner && !drawn && phase !== "idle" && <HeaderGufi from={corner.gufi} towards={{ x: away.x / far, y: away.y / far }} />}
    </>
  );
}
