// Contract between the simulation (core, levels) and whoever draws it (render).
// World units are meters: x grows to the right, y grows up, the play plane is z = 0.
// Every Rect is anchored at its bottom-left corner; characters are anchored at the
// center of their feet. The render reads this state and never changes it.

export type Rect = { x: number; y: number; w: number; h: number };

export type Theme = "under-page" | "card-depot" | "fuse-room" | "bobby-corner";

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

export type BoxSpawn = Rect & { id: string };
/** Shakes under Gufi's feet, then falls; it is back a few seconds later. */
export type Crumble = Rect & { id: string };
/**
 * Slides up while its plate is down. The rect is the closed door. `opensNear`: someone on the other
 * side opens it for good once Gufi has waited a moment closer than this (meters, along x).
 */
export type Door = Rect & { id: string; opensNear?: number };
/** Flat on the floor (it never blocks): down while a box or Gufi is on it. `door`: the id it opens. */
export type Plate = { id: string; x: number; y: number; w: number; door: string };
/**
 * Something round that comes rolling every `every` seconds, from `fromX` to `toX`, on a flat floor
 * at `y`. Made to be jumped over. Both ends must be out of sight (a hole, a pipe, a pit).
 */
export type Roller = { id: string; y: number; r: number; fromX: number; toX: number; speed: number; every: number; delay?: number };
/**
 * The dark comes after him: the lights die from the left. Starts when Gufi passes `triggerX`, with
 * its front at `startX`, and dies at `endX`, where there is light it cannot put out.
 */
export type Chase = { id: string; triggerX: number; startX: number; endX: number; speed: number };

/** A column of warm air: it lifts a ball of fur like him. `period`/`onFor`/`phase` as in `Hazard`; none = always on. */
export type Fan = Rect & { id: string; period?: number; onFor?: number; phase?: number };
/**
 * A platform (starts at `x`,`y`) that travels to `toX`,`toY` and back, `seconds`
 * each way, resting `rest` at the ends. With `plate`, it goes only while that plate is down and
 * comes back when it is released. It carries whoever stands on it.
 */
export type Lift = Rect & { id: string; toX: number; toY: number; seconds: number; rest?: number; plate?: string };
/** A wall switch: flips its circuit each time Gufi bumps into it (never again until he leaves it). */
export type Switch = Rect & { id: string; circuit: string };
/** A platform that is there only while its circuit is `when` (every circuit starts off, false). */
export type Phantom = Rect & { id: string; circuit: string; when: boolean };
/** Something in front that hides a side way and fades while Gufi is behind it. It never blocks. */
export type Veil = Rect & { id: string };

/** Center of the token. */
export type TokenSpawn = { id: string; x: number; y: number };
export type Checkpoint = { id: string; x: number; y: number };

export type Section = {
  id: string;
  fromX: number;
  toX: number;
  theme: Theme;
  /** Framing hint: visible world height in meters and how far above the feet the camera looks. */
  camera?: { height: number; offsetY: number };
};

/**
 * Who and what tells the story. Nothing here touches the game: the drawing and the sound read it.
 * cursor: sleep (wakes and flees when he comes), hover (around a light), rise (up the warm air),
 * flee (ahead of the dark), follow (goes with him from there on), gather (around Bobby).
 * draft: peek, flee, cross (far away), help (opens `door`), run (all three), gather (only at the end).
 * bobby: far (his shape, once). trace: punch (a mark on the wall), fur, niche (empty, his shape),
 * lamp (a small light he left on for the drafts), bowl (what he fed them from).
 */
export type Extra = { id: string; x: number; y: number } & (
  | { kind: "cursor"; act: "sleep" | "hover" | "rise" | "flee" | "follow" | "gather"; count?: number }
  | { kind: "draft"; act: "peek" | "flee" | "cross" | "help" | "run" | "gather"; who?: "cream" | "grey" | "small"; door?: string }
  | { kind: "bobby"; act: "far" }
  | { kind: "trace"; act: "punch" | "fur" | "niche" | "lamp" | "bowl" }
);
/** The broken light's wire, from the page's switch to Bobby's hand. `sparks`: x where it spits. */
export type Wire = { points: { x: number; y: number }[]; sparks: number[] };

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
  extras?: Extra[];
  wire?: Wire;
  tokens: TokenSpawn[];
  checkpoints: Checkpoint[];
  sections: Section[];
  start: { x: number; y: number };
  /** Bobby waits here; reaching him ends the slice. */
  bobby: { x: number; y: number };
};

export type GufiMood = "calm" | "scared" | "happy" | "strain";
export type BobbyMood = "sad" | "eating" | "happy";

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
  mood: GufiMood;
  dead: boolean;
};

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
  /** `y` is where it is now; `shaking` just before it falls. Same order as `LevelData.crumbles`. */
  crumbles: { id: string; y: number; shaking: boolean }[];
  /** 0 = closed, 1 = all the way up. Same order as `LevelData.doors`. */
  doors: { id: string; open: number }[];
  /** Same order as `LevelData.plates`. */
  plates: { id: string; down: boolean }[];
  /** Center. Not `active`: out of sight, waiting for its next trip. Same order as `LevelData.rollers`. */
  rollers: { id: string; x: number; y: number; active: boolean }[];
  /** Front of the dark that is after him, in x; null when nothing is. */
  dark: { x: number } | null;
  /** Same order as `LevelData.fans`. */
  fans: { id: string; active: boolean }[];
  /** Bottom-left corner now. Same order as `LevelData.lifts`. */
  lifts: { id: string; x: number; y: number }[];
  /** `on`: the state of its circuit. Same order as `LevelData.switches`. */
  switches: { id: string; on: boolean }[];
  /** Same order as `LevelData.phantoms`. */
  phantoms: { id: string; solid: boolean }[];
  /** `open`: Gufi is behind it. Same order as `LevelData.veils`. */
  veils: { id: string; open: boolean }[];
  /** `joy`: 0..1, the share of the tokens Gufi brought; every single one shows. */
  bobby: { mood: BobbyMood; joy: number };
  /** 0 = dark (he has just landed), 1 = lit: it comes up by itself, over many seconds, never all at once. */
  light: number;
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
  arrive(from: Spot, seconds: number): Spot & { landed: boolean };
};

export type CreateRenderer = (canvas: HTMLCanvasElement, level: LevelData, options: RenderOptions) => GameRenderer;
