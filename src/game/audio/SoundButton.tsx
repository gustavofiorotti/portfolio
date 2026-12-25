"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { isMuted, setMuted, useMuted } from "./muted";
import "./sound.css";

/** Turns the sound of the game off and on; so does the M key. The choice is remembered. */
export function SoundButton() {
  const t = useTranslations("game");
  const muted = useMuted();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyM" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      setMuted(!isMuted());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <button type="button" className="game-sound" data-muted={muted} aria-label={t(muted ? "unmute" : "mute")} onClick={() => setMuted(!muted)}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" fill="currentColor" />
        <path className="game-sound-waves" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4" />
        <path className="game-sound-off" d="M16 9.5l5 5M21 9.5l-5 5" />
      </svg>
    </button>
  );
}
