import { useSyncExternalStore } from "react";

let open = false;
const listeners = new Set<() => void>();

export function setGameOpen(value: boolean) {
  if (open === value) return;
  open = value;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** True while the game covers the page. */
export const useGameOpen = () => useSyncExternalStore(subscribe, () => open, () => false);
