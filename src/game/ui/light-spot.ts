export type LightSpot = { x: number; y: number; glass: boolean };

/** Where the light is on this page: the bulb in Bobby's hand on phones, the wall switch on desktops. */
export function lightSpot(): LightSpot | null {
  for (const [selector, glass] of [[".bobby-bulb", true], [".mascot-switch", false]] as const) {
    const r = document.querySelector(selector)?.getBoundingClientRect();
    if (r && r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2, glass };
  }
  return null;
}
