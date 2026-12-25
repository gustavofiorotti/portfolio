import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { fontVariables } from "@/lib/fonts";
import { themeInitScript } from "@/lib/theme";
import { ToastHost } from "@/components/ui/Toast";
import { AnimatedFavicon } from "./AnimatedFavicon";
import { DevTools } from "./DevTools";
import { ScrollJumps } from "./ScrollJumps";
import { SoundGate } from "./SoundGate";
import { ThemeColorSync } from "./ThemeColorSync";

/** <html> and <body> shared by the PT and EN root layouts. */
export async function RootShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  // pass locale and messages explicitly: the static export has no request to infer them from
  const messages = await getMessages({ locale });
  return (
    <html
      lang={locale === "pt" ? "pt-BR" : "en"}
      className={fontVariables}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        {/* first thing in <body>: runs before anything is painted */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
          <ToastHost />
          <AnimatedFavicon />
          <ScrollJumps />
          <ThemeColorSync />
          <SoundGate />
          {/* visual feedback toolbar for the agent, local dev only */}
          <DevTools />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
