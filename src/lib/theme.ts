export type Theme = "light" | "dark";
export const THEME_KEY = "theme";
export const INTRO_KEY = "intro-seen";

/**
 * The page background of each theme, for <meta name="theme-color">. The one place colors are
 * written outside globals.css: a meta tag cannot read a CSS variable. A test keeps them equal to --bg.
 */
export const THEME_COLOR: Record<Theme, string> = { light: "#fafaf9", dark: "#131211" };

/** Browser chrome (Safari's tab bar, Android's status bar) follows the theme chosen on the page. */
export const syncThemeColorScript = `function(t){var c=t==="dark"?"${THEME_COLOR.dark}":"${THEME_COLOR.light}";document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c)})}`;

/**
 * Runs inline before the first paint: applies the saved theme (or the system preference),
 * so the page never flashes the wrong colors, and marks whether the opening plays
 * (once per session, never with reduced motion).
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t;(${syncThemeColorScript})(t)}catch(e){document.documentElement.dataset.theme="light"}try{var d=document.documentElement;if(!sessionStorage.getItem("${INTRO_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="wait";setTimeout(function(){if(d.dataset.intro==="wait")delete d.dataset.intro},4000)}}catch(e){}})()`;
