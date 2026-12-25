import { useCallback, useSyncExternalStore } from "react";

/** Whether a media query holds, now and as it changes. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback((l: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", l);
    return () => media.removeEventListener("change", l);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
