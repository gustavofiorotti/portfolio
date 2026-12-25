"use client";
import { useEffect } from "react";
import { armSound, toggleSound, useSound } from "@/lib/sound";
import { ButtonLight } from "@/components/ui/ButtonLight";
import { SpeakerIcon } from "@/components/ui/SpeakerIcon";

/**
 * The 404 has no ⌘K menu, so its sounds have a button of their own: a speaker, with waves while
 * they are heard. Here they are on by default, from the first gesture, for who never chose.
 */
export function SoundButton({ text }: { text: { sound: string; soundOn: string; soundOff: string } }) {
  const on = useSound();
  useEffect(() => armSound(true), []);
  return (
    <button type="button" className="nf-sound" aria-label={text.sound} aria-pressed={on} title={on ? text.soundOff : text.soundOn} onClick={() => void toggleSound()}>
      <ButtonLight border />
      <SpeakerIcon on={on} size={20} />
    </button>
  );
}
