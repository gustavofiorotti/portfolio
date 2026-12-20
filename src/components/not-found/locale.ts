import type { Locale } from "@/i18n/locales";
import en from "@/messages/en.json";

const EN_PATH = /^\/en(?:\/|$)/;

/** The 404 is one static file for every URL: EN for paths under /en, PT for the rest. */
export function localeFromPath(pathname: string): Locale {
  return EN_PATH.test(pathname) ? "en" : "pt";
}

/** The tab title of the 404 in a locale. */
export function notFoundTitle(title: string): string {
  return `${title} · gus.poke.site`;
}

/**
 * Runs before the first paint: marks <html> with the visitor's locale, so CSS shows the right
 * texts (both are in the HTML) without a flash of the other language, and puts the EN tab title
 * in place (the static HTML carries the PT one).
 */
export const notFoundLocaleScript = `(function(){var en=${EN_PATH}.test(location.pathname);var r=document.documentElement;r.dataset.locale=en?"en":"pt";r.lang=en?"en":"pt-BR";if(en)document.title=${JSON.stringify(notFoundTitle(en.notFound.title))};})();`;
