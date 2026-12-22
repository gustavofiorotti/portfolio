/** The light bulb Bobby holds up on phones (?bobby=3): lit in the light theme, off in the dark one. */
export function Bulb({ lit }: { lit: boolean }) {
  return (
    <svg className="mascot-bulb" data-lit={lit} viewBox="0 0 40 56" aria-hidden="true">
      <path className="bulb-glass" d="M20 2.5C10.6 2.5 4 9.4 4 18c0 5.6 2.7 9.3 5.5 12.6 2 2.4 3.3 4.6 3.6 7.4h13.8c.3-2.8 1.6-5 3.6-7.4C33.3 27.3 36 23.6 36 18 36 9.4 29.4 2.5 20 2.5Z" />
      <path className="bulb-wire" d="M15.6 38 13.8 23.5l4 3.2 2.2-4 2.2 4 4-3.2L24.4 38" />
      <path className="bulb-shine" d="M10 17.5c.3-4.3 3-7.6 7-8.8" />
      <path className="bulb-cap" d="M13.5 38h13v8.2c0 1.6-1 3-2.5 3.6l-1.2.5c-.5 1.4-1.6 2.2-2.8 2.2s-2.3-.8-2.8-2.2l-1.2-.5a3.9 3.9 0 0 1-2.5-3.6V38Z" />
      <path className="bulb-thread" d="M13.5 41.8h13M13.5 45.4h13" />
    </svg>
  );
}
