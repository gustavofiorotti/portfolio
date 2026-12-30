// Feel of the movement, in meters and seconds. The levels are measured against these numbers:
// a full jump reaches ~1.6 m up and ~2.9 m across.
export const STEP = 1 / 60;
export const GUFI = { w: 0.8, h: 0.9 };
export const RUN_SPEED = 4.4;
export const PUSH_SPEED = 1.9;
/** Two boxes at once are another matter: this share of that speed. */
export const PUSH_MORE = 0.38;
/** He is a heavy ball of fur: he takes ~0.3 s to get going and slides a little before he stops. */
export const GROUND_ACCEL = 15;
export const GROUND_BRAKE = 20;
export const GROUND_TURN = 26;
export const AIR_ACCEL = 12;
export const GRAVITY = 28;
/** Falling pulls harder than rising: he hangs for less at the top and lands with weight. */
export const FALL_GRAVITY = 34;
/** Landing faster than this (a drop of ~1.8 m) costs him part of his speed. */
export const HARD_LANDING = 11;
export const HARD_LANDING_KEEP = 0.45;
export const JUMP_SPEED = 9.6;
/** Letting go of the button early keeps this share of the upward speed, once he has risen MIN_RISE seconds. */
export const JUMP_CUT = 0.45;
export const MIN_RISE = 0.07;
export const MAX_FALL = 16;
/** Still jumps this long after leaving an edge, or when pressed this long before landing. */
export const COYOTE = 0.09;
export const JUMP_BUFFER = 0.12;
export const FALL_LIMIT = -5;
/** How long each way to go lasts before he is back, seconds; and from when on the jump button cuts it short. */
export const DEAD_TIME = { fall: 1, shock: 2.35, crush: 3, box: 3, dark: 3 };
export const DEAD_LEAST = 0.9;
/** Cut short, what is left of it: the black still has to close. */
export const DEAD_REST = 0.42;
/** After the opening the light comes back by itself, this slowly; walking wakes it a little faster. */
export const LIGHT_TIME = 11;
export const LIGHT_WALKING = 1.7;
/** The switch works again: until its light has reached the page (the rest of the last scene is in reunion.ts). */
export const RELIGHT_TIME = 8.5;
/** Then the switch glows and the view comes back to all of them (render): only after that, the buttons. */
export const REUNION_TIME = 6.2;
/** From this far Bobby sees who is coming. */
export const BOBBY_SEES = 8;
export const BOBBY_REACH = 1.6;
/** Beside Bobby, touching his fur; and how high one has to jump to pass over him. */
export const BOBBY_BESIDE = 1.25;
export const BOBBY_TALL = 2;
/** Boxes farther than this from Gufi do not move: nothing can have touched them. */
export const AWAKE = 45;
export const TOKEN_REACH = 0.75;
export const HAPPY_TIME = 0.8;
export const CRUMBLE_SHAKE = 0.45;
export const CRUMBLE_BACK = 3;
/** Through a card with his head: what is left of his speed. */
export const CRUMBLE_BUTT = 0.97;
/** What a pane of glass that breaks under him leaves of his fall. */
export const GLASS_KEEPS = 0.35;
export const ROLLER_FLOOR = 5; // how far over its floor he still counts as in its way
/** The dock: how thick it is, how far from him an icon still swells, and how fast he has to go to wake it. */
export const DOCK_DEEP = 0.3;
export const DOCK_REACH = 2.6;
export const DOCK_RUNS = 2;
/** Seconds it takes to wake, to go back to sleep under him, and once he is off it. */
export const DOCK_WAKES = 1.1;
export const DOCK_SLEEPS = 0.9;
export const DOCK_LEFT = 0.4;
/** Up to this far over its highest icon he is still on it, as when he jumps. */
export const DOCK_OVER = 2.4;
/** What comes up under him by more than this in one step was beside him, not under him. */
export const LIFTED = 0.5;
/** Seconds an icon takes to turn into another. */
export const MORPH_TIME = 0.32;
/** A tube stutters this long before it goes out. */
export const TUBE_WARNS = 0.7;
export const DOOR_TIME = 0.6;
/** The one that shuts behind him is not lowered: it drops. */
export const SLAM_TIME = 0.24;
/** When the dark hits it, in seconds since it was shut out, and how hard; the same again every `DARK_ROUND` (core/siege.ts). */
export const DARK_BLOWS = [[0.08, 1], [0.72, 0.8], [1.36, 0.6], [3.5, 0.95], [4.1, 0.6]] as const;
export const DARK_ROUND = 6.5;
/** It keeps at it until he is this far past the door, which is then well out of the picture. */
export const DARK_HEARS = 14;
/** How long he waits by an `opensNear` door before someone opens it. */
/** A box this many meters out of the stretch it belongs to, and still for this many seconds, goes back to its place. */
export const STRAYED = 1;
export const STRAY_TIME = 1.2;
export const HELP_TIME = 1.5;
/** How far onto a plate something has to be to hold it down. */
export const PLATE_BITE = 0.25;
export const FUR = 0.1;
export const ROLLER_GRACE = 0.08;
/** Sent back in the middle of a chase, it is this far behind him, in meters, and already on its way: time to see it and run, not to stand there. */
export const DARK_RETURNS = 10;
/** The dark never falls much further behind than this, in meters: past it, it runs this much faster for each one. */
export const DARK_LEASH = 5.5;
export const DARK_HURRY = 0.55;
/** The dark this close behind scares him. */
export const DARK_NEAR = 6;
/** Warm air: how hard it pushes him up, and the speed he settles at. */
export const FAN_PUSH = 40;
export const FAN_RISE = 5;
/** How far over its top he bobs. */
export const FAN_BOB = 0.5;
/** A box is another matter: it takes its time to leave the floor, and goes up slower. */
export const FAN_BOX_PUSH = 7;
export const FAN_BOX_RISE = 2.8;
/** This share of the box in the wind is enough: it draws in the rest, this fast. */
export const FAN_BOX_IN = 0.7;
export const FAN_BOX_DRAW = 1.5;
/** What comes down with only its edge over him, up to this much of him, shoves him aside at this speed (m/s) instead. */
export const SHOVES_UP_TO = GUFI.w / 2;
export const SHOVE_SPEED = 6;
/** Without the box he needs, and nowhere to go but back: seconds until the game offers to take him there. */
export const STRANDED_TIME = 7;
/** A box coming down on him at this speed, over this much of him, is the end of him. */
export const CRUSH_SPEED = 2.4;
export const CRUSH_OVER = 0.22;
/** A checkpoint counts only this near it, in x past it and in y. */
export const CHECKPOINT_REACH = 4;
