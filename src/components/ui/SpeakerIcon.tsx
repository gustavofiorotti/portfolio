"use client";
import { useMorphPath } from "./MorphIcon";
import { SPEAKER_OFF, SPEAKER_ON } from "./morph-icons";

/** A speaker: with waves while the sounds come out, crossed out while they do not. Each wave bends into a stroke of the ×. */
export function SpeakerIcon({ on, size = 18 }: { on: boolean; size?: number }) {
  const d = useMorphPath(SPEAKER_OFF, SPEAKER_ON, on);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
      <path d={d} />
    </svg>
  );
}
