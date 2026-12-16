"use client";
import { useEffect } from "react";
import { syncThemeColor, useTheme } from "@/lib/theme-client";

/**
 * Keeps every <meta name="theme-color"> on the theme the page shows. Next writes its metadata
 * tags again after hydration (with the server's colors, which follow the system theme), so the
 * tags are corrected whenever the theme changes and whenever a new one lands in <head>.
 */
export function ThemeColorSync() {
  const theme = useTheme();
  useEffect(() => {
    syncThemeColor(theme);
    const observer = new MutationObserver(() => syncThemeColor(theme));
    observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["content"] });
    return () => observer.disconnect();
  }, [theme]);
  return null;
}
