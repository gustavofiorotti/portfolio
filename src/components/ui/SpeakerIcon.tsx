/** A speaker: with waves while the sounds come out, crossed out while they do not. */
export function SpeakerIcon({ on, size }: { on: boolean; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
      <path d={on ? "M15.5 9a4 4 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4" : "M16 9.8l4.5 4.5M20.5 9.8L16 14.3"} />
    </svg>
  );
}
