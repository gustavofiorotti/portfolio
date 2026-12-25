import { useSyncExternalStore } from "react";
import { chooseSound, onSoundChoice, soundChoice } from "@/lib/sound/choice";

/** The choice is the site's too (lib/sound/choice.ts). Only the default differs: the game has sound. */
export const isMuted = () => soundChoice() === false;

export function setMuted(next: boolean) {
  if (next !== isMuted()) chooseSound(!next);
}

export const onMuted = onSoundChoice;

export const useMuted = () => useSyncExternalStore(onMuted, isMuted, () => false);
