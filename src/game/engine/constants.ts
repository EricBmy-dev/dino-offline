export const BASE_GRAVITY = 2150;
export const JUMP_VELOCITY = 710;
export const PARTICLE_POOL_SIZE = 72;
export const RELAY_STEP_SCORE = 450;
export const FRENZY_STEP_SCORE = 600;
export const FRENZY_WARNING_DURATION = 2.2;
export const FRENZY_ACTIVE_DURATION = 8.5;
export const SPECIAL_EVENT_STEP_SCORE = 1000;
export const STARFALL_WARNING_DURATION = 1.6;
export const STARFALL_ACTIVE_DURATION = 8.0;
export const BOSS_WARNING_DURATION = 1.8;
export const BOSS_TELEGRAPH_DURATION = 0.82;
export const BOSS_TOTAL_PASSES = 3;
export const GHOST_SAMPLE_STEP = 0.1;
export const MAX_GHOST_SAMPLES = 1800;

// The simulation always advances by the same step, whatever the screen refresh rate
export const SIM_STEP = 1 / 60;
// Distance (game units) between the dino and the right edge, identical on every screen so that
// everyone gets the same time to react. The camera zooms to fit it.
export const LOOKAHEAD = 640;
export const MIN_DINO_X = 44;
export const MAX_DINO_X = 360;
// Past this distance behind the dino, anything is off screen on every device
export const EXIT_DISTANCE = MAX_DINO_X + 60;
// Hazards land / erupt at least this far ahead of the dino, even at top speed
export const HAZARD_REVEAL_TRAVEL = 380;
