"use client";
import { useSyncExternalStore } from "react";
import { isWebKitEngine } from "./browser";
import { play } from "./sound";
import { THEME_COLOR, THEME_KEY, type Theme } from "./theme";

const THEME_EVENT = "themechange";

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/**
 * Every element used to fade on its own clock (body 0.5 s, buttons 0.3 s, borders instantly),
 * so a theme switch looked broken. Now element transitions are switched off for the change and
 * the whole page crossfades as one picture (View Transitions); without that API it just snaps.
 */
let intended: Theme | null = null; // the theme last asked for, even before the page shows it
let switchId = 0; // only the latest switch may turn element transitions back on

/** Points every theme-color tag at the theme's background; skips tags already right (no observer loop). */
export function syncThemeColor(theme: Theme) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (m.getAttribute("content") !== THEME_COLOR[theme]) m.setAttribute("content", THEME_COLOR[theme]);
  });
}

const EDGE_MS = 150; // two frames were enough on the simulator; the rest is margin for a busy phone

/**
 * Safari tints its bars from what is fixed at the edges of the screen, and theme-color does not
 * overrule it. Once something covered the whole screen (the menu's backdrop) it kept that color,
 * even after it was gone, and the bars stayed on the old theme. A strip of the new background at
 * the top and at the bottom, there for a moment, makes it read the edges again. Measured on iOS 27: 1 px is ignored,
 * 4 px works only sometimes, 8 px and up always did.
 */
function retintEdges() {
  document.querySelectorAll(".edge-tint").forEach((e) => e.remove());
  const strips = ["top", "bottom"].map((side) => {
    const strip = document.createElement("div");
    strip.className = `edge-tint edge-tint-${side}`;
    strip.setAttribute("aria-hidden", "true");
    return strip;
  });
  document.body.append(...strips);
  requestAnimationFrame(() => setTimeout(() => strips.forEach((e) => e.remove()), EDGE_MS));
}

function applyTheme(theme: Theme) {
  const html = document.documentElement;
  html.classList.add("theme-switching");
  html.dataset.theme = theme;
  syncThemeColor(theme);
  if (isWebKitEngine(navigator.userAgent)) retintEdges();
  void html.offsetHeight; // commit the new colors while transitions are off
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

/**
 * Turns element transitions back on two frames after the switch. Nothing touches the glass's
 * backdrop-filter here: changing it (a one-frame blur radius bump used to "repaint" it after the
 * dry switch) makes WebKit rebuild the backdrop layer, and for a moment the header showed the
 * page through it, unblurred. Screenshots of WebKit (Playwright, portals) never draw
 * backdrop-filter, so check this only on real compositing (Safari, or the iOS Simulator video).
 */
function endSwitch(id: number) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (id !== switchId) return;
      document.documentElement.classList.remove("theme-switching", "theme-snapshot");
    }),
  );
}

/** Applies and remembers the theme, and tells listeners once the page has it. */
export function setTheme(theme: Theme) {
  intended = theme;
  const id = ++switchId;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // Chromium and Firefox crossfade the whole page; WebKit gets the dry switch (transitions off),
  // because its View Transition snapshots drop backdrop-filter and the header lost its glass.
  // Re-evaluate when Safari keeps backdrop-filter in snapshots: in a real Safari (not headless),
  // flip the theme with the header over content; if the glass keeps its blur through the
  // crossfade, WebKit can crossfade too (drop the isWebKitEngine check)
  if (typeof document.startViewTransition === "function" && !reduce && !isWebKitEngine(navigator.userAgent)) {
    // before the old snapshot is taken: snapshots drop backdrop-filter, so the glass goes dense
    // for the crossfade instead of turning see-through (theme-snapshot: only on this path; the
    // dry switch keeps the glass as it is, or the header jumped to the dense fill for a moment)
    document.documentElement.classList.add("theme-switching", "theme-snapshot");
    const vt = document.startViewTransition(() => applyTheme(theme));
    // a switch started during another one skips the older transition: that rejection is expected
    vt.ready.catch(() => {});
    vt.finished.catch(() => {}).finally(() => endSwitch(id));
  } else {
    applyTheme(theme);
    endSwitch(id);
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // private mode: the theme still applies for this visit
  }
}

/** Flips from the theme last asked for, so two quick toggles do not collapse into one. */
export function toggleTheme() {
  const theme = (intended ?? currentTheme()) === "dark" ? "light" : "dark";
  play("switch", theme === "light" ? 1 : 0);
  setTheme(theme);
}

/** Current theme as React state; follows every change to html[data-theme], from anywhere. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, currentTheme, () => "light");
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
