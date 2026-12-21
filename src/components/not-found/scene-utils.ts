import { useCallback, useSyncExternalStore } from "react";

export const noSubscribe = () => () => {};

/** Whether a media query matches, kept in step with it (false on the server). */
export function useMedia(query: string) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** A box relative to the page root (px); `from` and `to` give its top and bottom instead. */
export function boxIn(page: HTMLElement, el: Element | null, from?: Element | null, to?: Element | null) {
  if (!el) return null;
  const p = page.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const t = from ? from.getBoundingClientRect().top : r.top;
  const b = to ? to.getBoundingClientRect().bottom : r.bottom;
  return { l: r.left - p.left, r: r.right - p.left, t: t - p.top, b: b - p.top };
}
