import { useSyncExternalStore } from "react";

const KEY = "game-muted";
let muted: boolean | null = null;
const listeners = new Set<() => void>();

export function isMuted(): boolean {
  if (muted === null) {
    if (typeof window === "undefined") return false;
    try {
      muted = localStorage.getItem(KEY) === "1";
    } catch {
      muted = false; // storage blocked: only this visit remembers
    }
  }
  return muted;
}

export function setMuted(next: boolean) {
  if (next === isMuted()) return;
  muted = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {}
  listeners.forEach((l) => l());
}

export const onMuted = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useMuted = () => useSyncExternalStore(onMuted, isMuted, () => false);
