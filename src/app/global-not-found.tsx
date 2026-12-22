import type { Viewport } from "next";
import { NotFoundScene } from "@/components/not-found/NotFoundScene";
import { notFoundLocaleScript } from "@/components/not-found/locale";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

// no metadata title: NotFoundScene renders <title> in the visitor's language. Next adds
// <meta name="robots" content="noindex"> to the 404 on its own.
// viewportFit: on a phone on its side the room runs under the notch, instead of between two dark strips
// (not-found.css keeps the text, Bobby and his switch inside the safe area)
export const viewport: Viewport = { themeColor: "#131211", colorScheme: "dark", viewportFit: "cover" };

/**
 * One 404 for both root layouts (PT and EN route groups), served as out/404.html. It is always
 * dark; the visitor's language comes from the path, before the first paint (locale.ts).
 */
export default function GlobalNotFound() {
  return (
    <html lang="pt-BR" data-theme="dark" className={fontVariables} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: notFoundLocaleScript }} />
        <NotFoundScene />
      </body>
    </html>
  );
}
