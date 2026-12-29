"use client";
import { useTranslations } from "next-intl";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { SpeakerIcon } from "@/components/ui/SpeakerIcon";
import { toggleSound, useSound } from "@/lib/sound";

/**
 * The page's sounds. In the header, beside ⌘K and as big as it, but with no outline: only the speaker
 * (the finger still gets 44 px, ::after). Bobby's words stay clear of it, found by its "sound-toggle"
 * class (SpeechBubble). Where the header has no room for it, below 1024 px, it is a `tile` at the top
 * of the command menu, with its name and state. It shows what is heard, not what was chosen.
 */
export function SoundToggle({ tile }: { tile?: boolean }) {
  const t = useTranslations("nav");
  const on = useSound();
  const look = tile
    ? `menu-tile ${on ? "bg-fg" : ""}`
    : `sound-toggle btn-ghost flex size-9 shrink-0 items-center justify-center rounded-full transition-[color,transform,box-shadow] duration-300 after:absolute after:-inset-1 after:rounded-full max-lg:hidden ${on ? "text-fg" : "text-muted hover:text-fg"}`;
  return (
    <button type="button" aria-label={t(tile ? "sounds" : "sound")} aria-pressed={on} onClick={() => void toggleSound()} className={`btn ${look}`}>
      <ButtonLight border={tile} />
      <SpeakerIcon on={on} size={tile ? 22 : 18} />
      {tile && (
        <span className="menu-tile-text">
          {t("sounds")}
          <span className="menu-tile-note">{t(on ? "soundsOn" : "soundsOff")}</span>
        </span>
      )}
    </button>
  );
}
