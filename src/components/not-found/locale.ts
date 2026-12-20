import type { Locale } from "@/i18n/locales";

const EN_PATH = /^\/en(?:\/|$)/;

/** The 404 is one static file for every URL: EN for paths under /en, PT for the rest. */
export function localeFromPath(pathname: string): Locale {
  return EN_PATH.test(pathname) ? "en" : "pt";
}

/**
 * Runs before the first paint: marks <html> with the visitor's locale, so CSS shows the right
 * texts (both are in the HTML) without a flash of the other language.
 */
export const notFoundLocaleScript = `(function(){var en=${EN_PATH}.test(location.pathname);var r=document.documentElement;r.dataset.locale=en?"en":"pt";r.lang=en?"en":"pt-BR";})();`;
