"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { setGameOpen } from "./game-open";

// nothing of the game is downloaded until it opens
const GameOverlay = dynamic(() => import("./GameOverlay"), { ssr: false });

/**
 * Opens the game over the home page. For now only by address: ?jogo starts in the dark, like the
 * opening will leave it; ?jogo=N starts lit at checkpoint N.
 */
export function GameGate() {
  const [start, setStart] = useState<{ dark: boolean; checkpoint: number } | null>(null);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("jogo");
    if (value === null) return;
    const checkpoint = Math.max(0, Math.floor(Number(value)) || 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setStart({ dark: value === "", checkpoint });
  }, []);
  const opened = start !== null;
  useEffect(() => {
    setGameOpen(opened);
    return () => setGameOpen(false);
  }, [opened]);
  const exit = useCallback(() => setStart(null), []);
  return start && <GameOverlay {...start} onExit={exit} />;
}
