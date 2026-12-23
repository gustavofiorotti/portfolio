"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { writeClicks } from "@/components/mascot/egg-clicks";
import { SceneBoundary } from "@/components/mascot/stage-support";
import "./opening.css";
import { setGamePhase, useGamePhase } from "./game-open";
import { LogoFlight, type Spot } from "./LogoFlight";

// nothing of the game is downloaded until Bobby gets angry
const GameOverlay = dynamic(() => import("./GameOverlay"), { ssr: false });

const BLACKOUT_MS = 1100; // the light flickers, dies, and the switch falls
const LOAD_MAX_MS = 10_000; // the game never came (no network): the light comes back

function headerLogo(): Spot | null {
  const r = document.querySelector(".brand-logo")?.getBoundingClientRect();
  return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width } : null;
}

/**
 * Opens the game over the home page: after Bobby breaks the light, or by address. ?jogo starts in the
 * dark; ?jogo=N starts lit at checkpoint N; ?jogo=abertura plays the opening (MascotStage).
 */
export function GameGate() {
  const phase = useGamePhase();
  const [checkpoint, setCheckpoint] = useState(0);
  const [from, setFrom] = useState<Spot | null>(null);
  const [to, setTo] = useState<Spot | null>(null);
  const [landed, setLanded] = useState(true);

  useEffect(() => {
    const value = new URLSearchParams(location.search).get("jogo");
    if (value === null || value === "abertura") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setCheckpoint(Math.max(0, Math.floor(Number(value)) || 0));
    setGamePhase("open");
  }, []);

  useEffect(() => {
    if (phase !== "breaking") return;
    const spot = headerLogo();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- measured at the moment the light breaks
    setFrom(spot);
    setLanded(!spot);
    setCheckpoint(0);
    writeClicks(0); // the secret can be found again after the game
    const html = document.documentElement;
    html.dataset.light = "broken";
    const timer = setTimeout(() => setGamePhase("open"), BLACKOUT_MS);
    return () => {
      clearTimeout(timer);
      delete html.dataset.light;
    };
  }, [phase]);

  const land = useCallback(() => setLanded(true), []);
  const exit = useCallback(() => {
    setGamePhase("idle");
    setFrom(null);
    setTo(null);
    setLanded(true);
  }, []);

  // the dark stays until the game has drawn itself, or the page would flash lit while it loads
  const waiting = phase === "breaking" || (phase === "open" && !to);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(exit, LOAD_MAX_MS);
    return () => clearTimeout(timer);
  }, [waiting, exit]);

  return (
    <>
      {waiting && <div className="game-blackout" aria-hidden="true" />}
      {/* the file did not download, or there is no WebGL: back to the page, which must survive it */}
      {phase === "open" && (
        <SceneBoundary onError={exit}>
          <GameOverlay dark={checkpoint === 0} checkpoint={checkpoint} ready={landed} onPlace={setTo} onExit={exit} />
        </SceneBoundary>
      )}
      {from && (phase === "breaking" || phase === "open") && <LogoFlight from={from} to={phase === "open" ? to : null} onLand={land} />}
    </>
  );
}
