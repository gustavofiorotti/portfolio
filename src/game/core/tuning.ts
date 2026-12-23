// Feel of the movement, in meters and seconds. The levels are measured against these numbers:
// a full jump reaches ~1.6 m up and ~2.9 m across.
export const STEP = 1 / 60;
export const GUFI = { w: 0.8, h: 0.9 };
export const RUN_SPEED = 4.2;
export const PUSH_SPEED = 1.9;
export const GROUND_ACCEL = 26;
export const GROUND_BRAKE = 34;
export const AIR_ACCEL = 16;
export const GRAVITY = 28;
export const JUMP_SPEED = 9.6;
/** Letting go of the button early keeps this share of the upward speed. */
export const JUMP_CUT = 0.45;
export const MAX_FALL = 16;
/** Still jumps this long after leaving an edge, or when pressed this long before landing. */
export const COYOTE = 0.09;
export const JUMP_BUFFER = 0.12;
export const FALL_LIMIT = -5;
export const DEAD_TIME = 0.9;
export const LIGHT_TIME = 1.4;
export const EAT_TIME = 3;
export const BOBBY_REACH = 1.6;
export const TOKEN_REACH = 0.75;
export const HAPPY_TIME = 0.8;
