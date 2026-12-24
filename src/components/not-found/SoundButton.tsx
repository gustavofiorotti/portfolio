"use client";
import { useEffect } from "react";
import { armSound, toggleSound, useSound } from "@/lib/sound";
import { ButtonLight } from "@/components/ui/ButtonLight";

/** The 404 has no ⌘K menu, so its sounds have a button of their own: a speaker, with waves while they are on. */
export function SoundButton({ text }: { text: { sound: string; soundOn: string; soundOff: string } }) {
  const on = useSound();
  useEffect(() => armSound(), []);
  return (
    <button type="button" className="nf-sound" aria-label={text.sound} aria-pressed={on} title={on ? text.soundOff : text.soundOn} onClick={() => void toggleSound()}>
      <ButtonLight border />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
        <path d={on ? "M15.5 9a4 4 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4" : "M16 9.8l4.5 4.5M20.5 9.8L16 14.3"} />
      </svg>
    </button>
  );
}
