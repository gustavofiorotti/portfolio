import { useSyncExternalStore } from "react";
import { gameAudio } from "../audio";
import { startRip } from "./rip";

/**
 * idle: the page as always. armed: Bobby blew up and is on his way to the light. breaking: he broke
 * it, the page goes dark. open: the game covers the page.
 */
export type GamePhase = "idle" | "armed" | "breaking" | "open";

/** If the scene never gets to the switch (a stalled GPU), the light breaks by itself. */
export const ARMED_MAX_MS = 3500;

let phase: GamePhase = "idle";
let net: ReturnType<typeof setTimeout> | undefined;
let calm: ReturnType<typeof setTimeout> | undefined;
const CALM_MS = 60_000; // nobody made him explode: the page forgets about sound
const listeners = new Set<() => void>();

export function setGamePhase(next: GamePhase) {
  clearTimeout(net);
  if (next === "armed") net = setTimeout(breakLight, ARMED_MAX_MS);
  if (phase === next) return;
  phase = next;
  startRip(next === "breaking");
  listeners.forEach((l) => l());
}

/** Bobby reaches the light: breaks it when he is furious. False means an ordinary press. */
export function breakLight(): boolean {
  if (phase === "armed") setGamePhase("breaking");
  return phase !== "idle";
}

let arrived = false;
/** The game's file is here: what is left is this device getting it ready. */
export const gameArrived = () => arrived;
/** Fetches the game's file (once: the browser keeps it). */
export const fetchGame = () => void import("./GameOverlay").then(() => { arrived = true; }, () => {});

/** Fetches the game while he gets angry, so it is ready when he blows up. */
export const preloadGame = () => {
  gameAudio.arm(); // sound can only start inside a click, and the next one on Bobby is one
  clearTimeout(calm);
  calm = setTimeout(() => { if (phase === "idle") gameAudio.stop(); }, CALM_MS);
  fetchGame();
};

/**
 * What the address asks of the game (?jogo, ?jogo=N, ?jogo=abertura), to try it out; null when nothing.
 * Never in production: there the only way in is Bobby.
 */
export const askedFor = () => (process.env.BOBBY_METER ? new URLSearchParams(location.search).get("jogo") : null);
/** ?jogo=abertura: the opening, as if he had been clicked. */
export const asksOpening = () => askedFor()?.startsWith("abertura") === true;

/** The opening, asked for by a link: nobody has touched the page yet, so it would play in silence. */
export const needsTouch = () => asksOpening() && navigator.userActivation?.hasBeenActive === false;

/** Returns how to stop waiting. */
export function whenTouched(then: () => void): () => void {
  const stop = new AbortController();
  const go = () => {
    stop.abort();
    then();
  };
  for (const e of ["click", "keyup"]) window.addEventListener(e, go, { signal: stop.signal });
  return () => stop.abort();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useGamePhase = () => useSyncExternalStore(subscribe, () => phase, () => "idle" as const);
/** True while the game covers the page. */
export const useGameOpen = () => useGamePhase() === "open";
