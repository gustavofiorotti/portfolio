/**
 * The visitor's one choice about sound, for the site and the game: "0" with sound, "1" muted, nothing
 * when never chosen. Whoever asks reads it here, live, and both hear of every change.
 */
const KEY = "game-muted";

let memory: boolean | null = null; // for a browser that stores nothing: only this visit remembers
let unsaved = false; // the last choice did not get to the storage
const listeners = new Set<() => void>();

/** true: with sound; false: muted; null: never chose, each place has its own default. */
export function soundChoice(): boolean | null {
  if (typeof window === "undefined" || unsaved) return memory;
  try {
    const stored = localStorage.getItem(KEY);
    return stored === null ? null : stored === "0";
  } catch {
    return memory;
  }
}

/** Whether the visitor ever chose, here or in the game, to have the sounds on or off. */
export function soundChosen(): boolean {
  try {
    return unsaved || localStorage.getItem(KEY) !== null;
  } catch {
    return true; // storage blocked: no way to tell
  }
}

export function chooseSound(on: boolean) {
  memory = on;
  try {
    localStorage.setItem(KEY, on ? "0" : "1");
    unsaved = false;
  } catch {
    unsaved = true;
  }
  listeners.forEach((l) => l());
}

/** Hears of a change made by the site, by the game or in another tab. Returns how to stop. */
export function onSoundChoice(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

if (typeof window !== "undefined") window.addEventListener("storage", () => listeners.forEach((l) => l()));
