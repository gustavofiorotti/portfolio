import { useSyncExternalStore } from "react";

/** Where the header keeps only the menu button (Tailwind's `max-lg`): sounds and language are inside it. */
const NARROW = "(max-width: 1023.98px)";
const isNarrow = () => window.matchMedia?.(NARROW).matches ?? false;
function onNarrow(notify: () => void) {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener("change", notify);
  return () => query?.removeEventListener("change", notify);
}

export const useNarrow = () => useSyncExternalStore(onNarrow, isNarrow, () => false);
