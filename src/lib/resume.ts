import type { Locale } from "@/i18n/locales";
import pages from "./resume-pages.json";

/** The résumé PDF for each language, served from public/: /en offers the English one. */
export const RESUME_URLS: Record<Locale, string> = {
  pt: "/curriculo-gustavo-fiorotti.pdf",
  en: "/curriculo-gustavo-fiorotti-en.pdf",
};

/**
 * The same PDFs as a download: vercel.json answers ?download with Content-Disposition: attachment,
 * because iOS Safari (and some Android browsers) ignore the download attribute on a PDF and open it
 * in a tab instead. The view (in-site preview, "open in a new tab") keeps the plain URL.
 */
export const resumeDownload = (url: string) => `${url}?download`;

export type ResumePage = { src: string; width: number; height: number };

/** The résumé of a language: its PDF and the pictures of its pages for the in-site preview. */
export function resumeFor(locale: Locale): { url: string; download: string; pages: ResumePage[] } {
  return { url: RESUME_URLS[locale], download: resumeDownload(RESUME_URLS[locale]), pages: pages[locale].pages };
}
