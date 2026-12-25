"use client";
import { useTranslations } from "next-intl";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { SpeakerIcon } from "@/components/ui/SpeakerIcon";
import { toggleSound, useSound } from "@/lib/sound";
import "./sound-toggle.css";

/** The page's sounds, quietly in the top right corner. It shows what is heard, not what was chosen. */
export function SoundToggle() {
  const t = useTranslations("nav");
  const on = useSound();
  return (
    <button type="button" className="sound-toggle" aria-label={t("sound")} aria-pressed={on} onClick={() => void toggleSound()}>
      <ButtonLight />
      <SpeakerIcon on={on} size={16} />
    </button>
  );
}
