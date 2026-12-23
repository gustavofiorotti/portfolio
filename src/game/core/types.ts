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
/** Touching one sends Gufi back to the last checkpoint. `period`: seconds of a full on/off cycle. */
export type Hazard = Rect & { id: string; kind: HazardKind; period?: number; onFor?: number };

export type BoxSpawn = Rect & { id: string };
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

export type LevelData = {
  width: number;
  solids: Solid[];
  hazards: Hazard[];
  boxes: BoxSpawn[];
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
  bobby: { mood: BobbyMood };
  /** 0 = dark (opening), 1 = lit. */
  light: number;
  /** Goes up by one on every respawn: the camera cuts instead of travelling back. */
  respawns: number;
};

export type RenderOptions = { quality: "low" | "high"; reducedMotion: boolean };

export type GameRenderer = {
  /** `alpha` (0..1) interpolates between the last two simulation steps; `dt` is the real frame time in seconds. */
  draw(prev: GameView, next: GameView, alpha: number, dt: number): void;
  resize(width: number, height: number, dpr: number): void;
  dispose(): void;
  /** Where Gufi is on the canvas for this state: his center and diameter, in CSS px. The opening lands there. */
  locate(view: GameView): { x: number; y: number; size: number };
};

export type CreateRenderer = (canvas: HTMLCanvasElement, level: LevelData, options: RenderOptions) => GameRenderer;
