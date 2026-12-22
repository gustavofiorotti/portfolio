/** The room's colours, read from the site's tokens (globals.css), so the 3D scene uses the same ones as the page. */
const TOKENS = {
  night: "--room-night",
  wall: "--room-wall",
  horizon: "--room-horizon",
  floor: "--room-floor",
  yellow: "--room-yellow",
  sky: "--room-sky",
  oat: "--room-oat",
  seam: "--room-seam",
  rug: "--room-rug",
  kraft: "--room-kraft",
  mat: "--room-mat",
  frame: "--room-frame",
  cord: "--room-cord",
  bulb: "--room-bulb",
  bulbLit: "--room-bulb-lit",
  label: "--room-label",
  labelInk: "--room-label-ink",
  wallShadow: "--room-wall-shadow",
  contact: "--room-contact",
  matShade: "--room-mat-shade",
  bagFold: "--room-bag-fold",
  daylight: "--room-daylight",
  groundLight: "--room-ground-light",
  sun: "--room-sun",
  lamp: "--room-lamp",
  torch: "--room-torch",
  token: "--bobby",
} as const;

export type Palette = Record<keyof typeof TOKENS, string>;

export function readPalette(el: Element = document.documentElement): Palette {
  const css = getComputedStyle(el);
  const out = {} as Palette;
  for (const [k, name] of Object.entries(TOKENS)) out[k as keyof Palette] = css.getPropertyValue(name).trim();
  return out;
}
