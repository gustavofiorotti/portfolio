/** The header's menu icon (its button below 1024 px), also said by Bobby in the middle of a line. */
export function MenuIcon({ size = 18, className }: { size?: number | string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  );
}
