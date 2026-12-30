import type { Call } from "./call";
// Contract between the simulation (core, levels) and whoever draws it (render).
// World units are meters: x grows to the right, y grows up, the play plane is z = 0.
// Every Rect is anchored at its bottom-left corner; characters are anchored at the
// center of their feet. The render reads this state and never changes it.

export type Rect = { x: number; y: number; w: number; h: number };

export type Theme = "under-page" | "card-depot" | "fuse-room" | "glass-hall" | "bobby-corner";

/** What a solid looks like; all of them collide the same way. */
export type SolidKind = "ground" | "ledge" | "wall";
export type Solid = Rect & { kind: SolidKind };

export type HazardKind = "pit" | "sparks";
/**
 * Touching one sends Gufi back to the last checkpoint. `period`: seconds of a full on/off cycle,
 * `phase`: how far into it the hazard starts.
 * Sparks come in two sizes that must read apart at a glance: low ones (up to LOW_SPARKS tall) are
 * jumped over, tall ones are a curtain that can only be waited for.
 */
export type Hazard = Rect & { id: string; kind: HazardKind; period?: number; onFor?: number; phase?: number };

/** `look`: only how it is drawn. */
export type BoxSpawn = Rect & { id: string; look?: "zero" };
/**
 * Shakes under Gufi's feet, then falls; it is back a few seconds later. From below, his head goes through it.
 * Glass does not come back; `brittle`: nor does it hold him even for an instant.
 */
export type Crumble = Rect & { id: string; look?: "glass"; brittle?: boolean; /** Only the weight of a box breaks it. */ thick?: boolean };
/**
 * Slides up while its plate is down. The rect is the closed door. `opensNear`: someone on the other
 * side opens it for good once Gufi has waited a moment closer than this (meters, along x). `sinks`:
 * it goes down into the ground instead, where there is another floor right over it. `shutsPast`: open
 * until Gufi is past this x, and then it comes down behind him for good.
 */
export type Door = Rect & { id: string; opensNear?: number; sinks?: boolean; shutsPast?: number };
/**
 * Flat on the floor (it never blocks): down while a box or Gufi is on it. `door`: the id it opens, ""
 * when it works something else. `holds`: seconds it takes to come back up once let go of, and until then it counts as down.
 */
export type Plate = { id: string; x: number; y: number; w: number; door: string; holds?: number };
/**
 * Something round that comes rolling from `fromX` to `toX`, on a flat floor at `y`, once Gufi is in
 * its way (and past `trip`, going the same way as it), and again every `every` seconds while he is. Made to be jumped over. Both ends must be out of sight (a hole, a pipe, a pit).
 */
export type Roller = { id: string; y: number; r: number; fromX: number; toX: number; speed: number; every: number; delay?: number; trip?: number };
/**
 * The dark comes after him: the lights die from the left. Starts when Gufi passes `triggerX`, with
 * its front at `startX`, and dies at `endX`, against something it cannot go through. Falls too far
 * behind and it hurries. With `endX` left of `triggerX` it runs the other way. `fromY`/`toY`: only on the floor between them, for levels
 * whose way folds back over itself.
 */
export type Chase = { id: string; triggerX: number; startX: number; endX: number; speed: number; fromY?: number; toY?: number };

/** A column of warm air: it lifts a ball of fur like him, and a box up to its top. `period`/`onFor`/`phase` as in `Hazard`; none = always on. With `plate`, only while that plate is down. */
export type Fan = Rect & { id: string; period?: number; onFor?: number; phase?: number; plate?: string };
/**
 * A platform (starts at `x`,`y`) that travels to `toX`,`toY` and back, `seconds`
 * each way, resting `rest` at the ends. With `plate`, it goes only while that plate is down and
 * comes back when it is released. It carries whoever stands on it.
 */
export type Lift = Rect & { id: string; toX: number; toY: number; seconds: number; rest?: number; plate?: string };
/** A wall switch: flips its circuit each time Gufi bumps into it (never again until he leaves it). */
export type Switch = Rect & { id: string; circuit: string; /** Only how it is drawn: the porcelain one, that the page used to have, and the button that hangs `under` another switch. */ look?: "china" | "under"; /** It does not flip its circuit: it always leaves it like this. */ sets?: boolean };
/** A platform that is there only while its circuit is `when` (every circuit starts off, false). */
export type Phantom = Rect & { id: string; circuit: string; when: boolean; /** Only how it is drawn: a stroke that folds into an ×, like the icons of the page. */ look?: "stroke" };
/**
 * A row of `n` icons, `w` wide each, flush with the floor at `y`. They swell under whoever runs over
 * them, up to `rise`, the nearest the most, and go back down when he stops.
 */
export type Dock = { id: string; x: number; y: number; n: number; w: number; rise: number };
/** A tube of light that holds him only while it is lit. `period`/`onFor`/`phase` as in `Hazard`; none = always lit. */
export type Tube = Rect & { id: string; period?: number; onFor?: number; phase?: number };
/**
 * An icon as big as a room, that turns into another when he touches it: with his head from below, or
 * by standing on it. `parts`: what holds him in each of its two shapes, null where a part holds
 * nobody. Turned, it stays `holds` seconds; `stays`: and all the while he is on it. `delay`: seconds
 * from his touch until it turns.
 */
export type Morph = { id: string; look: "menu" | "plus"; by: "head" | "feet"; holds: number; delay?: number; stays?: boolean; parts: { off: Rect | null; on: Rect | null }[] };
/** Where he ends up when he leaves `box` behind, up on the place it waits: stay there long enough and the game offers the way back. */
type Strand = Rect & { id: string; box: string };
/** Something in front that hides a side way and fades while Gufi is behind it. It never blocks. */
export type Veil = Rect & { id: string };

/** Center of the token. */
export type TokenSpawn = { id: string; x: number; y: number };
/** In the order of the way, never by x. `facing`: where the way goes from here (1, right, when absent). */
export type Checkpoint = { id: string; x: number; y: number; facing?: 1 | -1 };

export type Section = {
  id: string;
  fromX: number;
  toX: number;
  /** Only between these heights, when floors with other airs or framings lie over the same x. */
  fromY?: number;
  toY?: number;
  theme: Theme;
  /** Framing hint: visible world height in meters and how far above the feet the camera looks. */
  /** `phoneY`: the same `offsetY` on a phone held sideways, where the buttons cover the lower corners. */
  camera?: { height: number; offsetY: number; phoneY?: number };
};

/**
 * Who and what tells the story; `y` is the floor unless said. Nothing here touches the game: the
 * drawing and the sound read it. Cursors live there like moths; drafts are early versions of Bobby.
 */
export type ExtraKind =
  | "cable-spark" // where the broken light's wire spits
  | "cursor-asleep" | "cursor-light" | "cursor-wind" | "cursor-flee" | "cursor-follow" | "cursor-home"
  | "draft-flee" | "draft-cross" | "draft-peek" | "draft-help" | "draft-run" | "draft-home" | "draft-below" | "draft-sewn"
  | "punch-mark" | "fur-scrap" | "bobby-far"
  | "niche" // empty, his shape
  | "sign-four" // each of the two that stand where the 0 belongs (render/sign.ts)
  | "room" // the one of the page that does not exist, with nobody in it
  | "screens" | "models" | "needle" | "torch-lit" | "hose" | "ruler" | "frosted" // what the site gave up (scenery/keepsakes.ts)
  | "shard" | "sack" // the pieces of the switch he dropped on his way, and what he ate
  | "drawing" // chalk, by him: `count` tells which (1 alone, 2 someone small, 3 the two of them)
  | "lamp" | "bowl"; // the small light he left on for the drafts, and what he fed them from
export type Extra = { id: string; kind: ExtraKind; x: number; y: number; count?: number };

export type LevelData = {
  width: number;
  solids: Solid[];
  hazards: Hazard[];
  boxes: BoxSpawn[];
  crumbles: Crumble[];
  doors: Door[];
  plates: Plate[];
  rollers: Roller[];
  chases: Chase[];
  fans: Fan[];
  lifts: Lift[];
  switches: Switch[];
  phantoms: Phantom[];
  veils: Veil[];
  docks?: Dock[];
  tubes?: Tube[];
  morphs?: Morph[];
  strands?: Strand[];
  extras?: Extra[];
  tokens: TokenSpawn[];
  checkpoints: Checkpoint[];
  sections: Section[];
  start: { x: number; y: number };
  /** Bobby waits here; reaching him ends the slice. */
  bobby: { x: number; y: number };
};

export type GufiMood = "calm" | "scared" | "happy" | "strain";
/** `amazed`: he has seen Gufi coming, still some way off. */
export type BobbyMood = "sad" | "amazed" | "eating" | "happy";

/** What got him. `box`: anything heavy that came down on him, a lift or a door too. */
export type Fate = "fall" | "shock" | "crush" | "box" | "dark";

export type GufiView = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  /** Vertical speed of the last landing, and how long ago it was: drives the squash. */
  landSpeed: number;
  sinceLand: number;
  pushing: boolean;
  /** How many boxes he is pushing at once. */
  load: number;
  mood: GufiMood;
  dead: boolean;
  fate: Fate;
  /** Seconds since then. */
  deadFor: number;
};

/** `x`: the face of the door it is at; `lasts`: seconds it has been at it; `over`: he left, and it only waits there. */
export type Siege = { x: number; dir: 1 | -1; lasts: number; over: boolean };

export type GameView = {
  /** Seconds of simulation. */
  time: number;
  gufi: GufiView;
  /** Same order and ids as `LevelData.boxes`. */
  boxes: { id: string; x: number; y: number }[];
  /** Same order and ids as `LevelData.tokens`. */
  tokens: { id: string; taken: boolean }[];
  /** Same order and ids as `LevelData.hazards`; a pit is always active. */
  hazards: { id: string; active: boolean }[];
  /** `y` is where it is now; `shaking` just before it falls; `broken`: from then until it is back; `butted`: by his head, from below. Same order as `LevelData.crumbles`. */
  crumbles: { id: string; y: number; shaking: boolean; broken: boolean; butted: boolean }[];
  /** 0 = closed, 1 = all the way up. Same order as `LevelData.doors`. */
  doors: { id: string; open: number }[];
  /** Same order as `LevelData.plates`. */
  plates: { id: string; down: boolean; /** What is left of its time, 1 while something is on it. Only those that hold. */ left?: number }[];
  /** Center. Not `active`: out of sight, waiting for its next trip. Same order as `LevelData.rollers`. */
  rollers: { id: string; x: number; y: number; active: boolean }[];
  /** Front of the dark that is after him, in x, and which way it runs; null when nothing is. */
  dark: { x: number; dir: 1 | -1 } | null;
  /** The dark behind the door that shut it out; null until then. */
  siege: Siege | null;
  /** Same order as `LevelData.fans`. */
  fans: { id: string; active: boolean }[];
  /** Bottom-left corner now. Same order as `LevelData.lifts`. */
  lifts: { id: string; x: number; y: number }[];
  /** `on`: the state of its circuit. Same order as `LevelData.switches`. */
  switches: { id: string; on: boolean }[];
  /** Same order as `LevelData.phantoms`. */
  phantoms: { id: string; solid: boolean }[];
  /** How far each icon stands over the floor; `energy`: how awake it is, 0..1. Same order as `LevelData.docks`. */
  docks: { id: string; energy: number; tops: number[] }[];
  /** `left`: seconds until it goes out, or until it is back. Same order as `LevelData.tubes`. */
  tubes: { id: string; on: boolean; left: number }[];
  /** `turn`: 0..1, how far it is into its other shape; `left`: what is left of its time there, 0..1; `shaking`: about to turn. Same order as `LevelData.morphs`. */
  morphs: { id: string; on: boolean; turn: number; left: number; shaking: boolean }[];
  /** `open`: Gufi is behind it. Same order as `LevelData.veils`. */
  veils: { id: string; open: boolean }[];
  /** `joy`: 0..1, the share of the tokens Gufi brought; every single one shows. */
  bobby: { mood: BobbyMood; joy: number; /** Seconds since they met (what happens when: reunion.ts), or -1. */ since: number };
  /** The end: 0 = the wire's two ends apart, 1 = the light has run back along it to the page's switch. */
  ending: number;
  /** 0 = dark (he has just landed), 1 = lit: it comes up by itself, over many seconds, never all at once. */
  light: number;
  /** He has been a while where nothing can be done without a box he left behind. */
  stranded: boolean;
  /** Goes up by one on every respawn: the camera cuts instead of travelling back. */
  respawns: number;
};

export type RenderOptions = { quality: "low" | "high"; reducedMotion: boolean };

/** A place on the screen, in CSS px: a center and a diameter. */
export type Spot = { x: number; y: number; size: number };

export type GameRenderer = {
  /** Builds and compiles everything in small slices, before the canvas is seen; `draw` then costs nothing extra. */
  prepare?(): Promise<void>;
  /** `alpha` (0..1) interpolates between the last two simulation steps; `dt` is the real frame time in seconds. */
  draw(prev: GameView, next: GameView, alpha: number, dt: number): void;
  resize(width: number, height: number, dpr: number): void;
  dispose(): void;
  /** Where Gufi is on the canvas for this state: his center and diameter, in CSS px. The opening lands there. */
  locate(view: GameView): Spot;
  /**
   * The opening, called right before `draw` on every frame of it: the header's Gufi is already the
   * 3D one. At `seconds` = 0 he must match the logo at `from` (place, size, facing us, same eyes), so
   * nobody sees the drawing change; then he looks around in the dark, drifts down, turns and grows
   * into the first frame of the game. Around him there is only black: the glow that goes with him is
   * drawn by the page, over the canvas, at the place returned here (his center and diameter now).
   * Once `landed`, it is not called again.
   */
  arrive(from: Spot, seconds: number, light?: { x: number; y: number; /** What it was: a bulb, or a wall switch. Not said: nothing of it is left to see. */ glass?: boolean }): Spot & { landed: boolean };
  /** The call from the dark, before each draw while it lasts: where he looks and how he answers. */
  hear?(call: Call): void;
  /** The way back: he is `left` of the flight away from `to` (1 on the floor, 0 there). Before each draw, like `arrive`. */
  home(to: Spot, left: number): void;
};

export type CreateRenderer = (canvas: HTMLCanvasElement, level: LevelData, options: RenderOptions) => GameRenderer;
