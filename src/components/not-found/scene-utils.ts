import { useCallback, useSyncExternalStore } from "react";
import type { Box } from "./landing";
import type { Room } from "./room/room-scene";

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

/** What stands on the floor (client px): the page's own elements, and the 3D room's pouf, bowl and bag. */
export function onTheFloor(page: HTMLElement | null, els: (Element | null)[], room?: ReturnType<Room["boxes"]>): Box[] {
  const p = page?.getBoundingClientRect();
  if (!p) return [];
  const things = room ? [room.pouf, room.bowl, room.bag].filter(Boolean) : [];
  return [
    ...els.flatMap((el) => el?.getBoundingClientRect() ?? []),
    ...things.map((b) => ({ left: p.left + b.l, right: p.left + b.r, top: p.top + b.t, bottom: p.top + b.b })),
  ];
}

/** A #rrggbb color token as "r g b", for rgb(… / alpha) strings on the canvas. */
export function tokenRgb(name: string): string {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "7 6 6";
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}
