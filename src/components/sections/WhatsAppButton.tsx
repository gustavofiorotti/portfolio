"use client";

import { useState, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import { CONTACT } from "@/lib/contact";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { FilledGlyph, GLYPHS, GlassGlyph, RESTING_LIGHT, type Light } from "./DockIcon";

/**
 * The wide WhatsApp button over the dock: the dock's own glass and glyph, as wide as the bar at
 * rest (footer.css), and apart from it. The dock keeps its field to itself (Gustavo, 28/12).
 */
export function WhatsAppButton() {
  const t = useTranslations("contact");
  const [light, setLight] = useState<Light>(RESTING_LIGHT);

  function onMove(e: PointerEvent<HTMLAnchorElement>) {
    if (e.pointerType === "touch") return;
    const glyph = e.currentTarget.querySelector("svg")?.getBoundingClientRect();
    if (!glyph?.width) return;
    // the pointer in the glyph's 24×24 units, like the dock's icons
    setLight({ x: ((e.clientX - glyph.left) / glyph.width) * 24, y: ((e.clientY - glyph.top) / glyph.height) * 24, z: 7, strength: 2.6 });
  }

  return (
    <a
      // opens the chat with the greeting already typed; the visitor is the one who sends it
      href={`${CONTACT.whatsapp}?text=${encodeURIComponent(t("whatsappMessage"))}`}
      target="_blank"
      rel="noopener"
      aria-label={t("newTab", { name: t("whatsapp") })}
      onPointerMove={onMove}
      onPointerLeave={() => setLight(RESTING_LIGHT)}
      className="whatsapp-button glass reveal font-display"
    >
      <ButtonLight border />
      <span className="whatsapp-glyph">
        <GlassGlyph light={light} lit={light !== RESTING_LIGHT}>
          {(filter) => <FilledGlyph d={GLYPHS.whatsapp} filter={filter} />}
        </GlassGlyph>
      </span>
      {t("whatsapp")}
    </a>
  );
}
