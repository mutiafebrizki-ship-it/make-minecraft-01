// HOLLOWTURN — tuning. Everything the feel of the game rests on lives here.

export const WORLD_W = 200;
export const WORLD_H = 120;

// Rows at the very top and bottom are open void: touching either one ends the run.
// Two realms hang around a chasm, so a fall in either direction is lethal once the
// ground under you has been mined through.
export const VOID_TOP_ROWS = 3;
export const VOID_BOTTOM_ROWS = 2;

// Physics, in tiles per second.
export const GRAVITY = 44;
export const MAX_FALL = 24;
export const RUN_SPEED = 8.4;
export const ACCEL = 62;
export const AIR_ACCEL = 26;
export const JUMP_SPEED = 12.6;
export const COYOTE_TIME = 0.09;

// Reaching and mining.
export const REACH = 5.4;
export const PLACE_COOLDOWN = 0.09;
export const MINE_COOLDOWN = 0.06;

// Rendering.
export const VISIBLE_ROWS = 24;
export const TITLE_SEED = 1337;

// A run is scored on sunshards brought home, blocks placed and time taken.
export const SHARDS_TO_WIN = 3;

export const PALETTE = {
  skyTop: '#080a18',
  skyMid: '#141736',
  skyLow: '#221a3e',
  skyBottom: '#2b1c40',
  chasm: '#05060e',
  dust: '#9fb4ff',
  ink: '#eef0ff',
  dim: '#9aa3c7',
  amber: '#ffb347',
  teal: '#4fe3d0',
  rose: '#e0566f',
};
