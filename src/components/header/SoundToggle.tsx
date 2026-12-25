"use client";
import { useTranslations } from "next-intl";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { SpeakerIcon } from "@/components/ui/SpeakerIcon";
import { toggleSound, useSound } from "@/lib/sound";

/**
 * The page's sounds, in the header beside ⌘K and as big as it, but with no outline: only the speaker.
 * It shows what is heard, not what was chosen. On phones it takes less room in the row, for the
 * topics; the finger still gets 44 px (::after). Bobby's words stay clear of it, found by its
 * "sound-toggle" class (SpeechBubble).
 */
export function SoundToggle() {
  const t = useTranslations("nav");
  const on = useSound();
  return (
    <button
      type="button"
      aria-label={t("sound")}
      aria-pressed={on}
      onClick={() => void toggleSound()}
      className={`sound-toggle btn btn-ghost flex size-9 shrink-0 items-center justify-center rounded-full transition-[color,transform,box-shadow] duration-300 after:absolute after:-inset-1 after:rounded-full max-[800px]:-mx-1 max-[360px]:mr-0 max-[360px]:-ml-2 ${on ? "text-fg" : "text-muted hover:text-fg"}`}
    >
      <ButtonLight />
      <SpeakerIcon on={on} />
    </button>
  );
}
