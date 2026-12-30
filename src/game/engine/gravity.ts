import { soundSynth } from '../audio';
import { EXIT_DISTANCE, LOOKAHEAD } from './constants';
import { EngineState } from './state';

/** Height between the floor and the ceiling, the same on every screen tall enough for it */
const CORRIDOR_HEIGHT = 300;
/** What a jump with a tall hat needs */
const MIN_CORRIDOR_HEIGHT = 190;
/** Room for the score at the top of short screens */
const HUD_HEIGHT = 76;
const PORTAL_MIN_SPACING = 5200;
const PORTAL_EXTRA_SPACING = 2600;
const FLIP_DURATION = 0.28;

/*
 * With inverted gravity, portals send the dino from the floor to the ceiling and back.
 *
 * The simulation never needs to know which one it is on: heights are always measured from the
 * surface the dino runs on, and only the drawing turns things over. What lies beyond a portal
 * belongs to the other surface.
 */

export function hasGravityPortals(s: EngineState): boolean {
  return s.gameState !== 'TITLE_MENU' && s.activeModifiers.includes('inverted-gravity');
}

export function getCeilingY(s: EngineState): number {
  const available = s.groundY - HUD_HEIGHT;
  return s.groundY - Math.max(MIN_CORRIDOR_HEIGHT, Math.min(CORRIDOR_HEIGHT, available));
}

/** Whether what stands at `x` is on the ceiling. */
export function isOnCeiling(s: EngineState, x: number): boolean {
  const portal = s.gravityPortal;
  if (!portal) return s.onCeiling;
  return x < portal.x ? !portal.toCeiling : portal.toCeiling;
}

/** Same point, seen from the other surface. Works both ways. */
export function mirrorY(s: EngineState, y: number): number {
  return getCeilingY(s) + s.groundY - y;
}

/**
 * Puts a portal in place of the next obstacle when one is due. Returns the distance to keep clear
 * after it, or null. It must only depend on the course, never on what the player did.
 */
export function trySpawnPortal(s: EngineState, effectiveSpeed: number): number | null {
  if (
    !hasGravityPortals(s) ||
    s.gravityPortal ||
    s.scrollDist < s.nextPortalDist ||
    s.queuedHighFlyer ||
    s.specialEventPhase !== 'none' ||
    s.scrollDist - s.lastHazardDist < LOOKAHEAD
  ) {
    return null;
  }
  s.gravityPortal = {
    x: s.dino.x + LOOKAHEAD + 40,
    toCeiling: !s.onCeiling,
    crossed: false,
  };
  s.nextPortalDist = s.scrollDist + PORTAL_MIN_SPACING + s.rand('events') * PORTAL_EXTRA_SPACING;
  // Enough to fall to the other side, land and see the next obstacle coming
  return 260 + effectiveSpeed * 0.95;
}

export function updateGravity(s: EngineState, dt: number, effectiveSpeed: number) {
  s.flipTimer = Math.max(0, s.flipTimer - dt);
  const portal = s.gravityPortal;
  if (!portal) return;
  portal.x -= effectiveSpeed * dt;
  if (!portal.crossed && portal.x <= s.dino.x + s.dino.width * 0.5) {
    portal.crossed = true;
    flipGravity(s);
  } else if (portal.x < s.dino.x - EXIT_DISTANCE) {
    s.gravityPortal = null;
  }
}

function flipGravity(s: EngineState) {
  const maxHeight = s.groundY - getCeilingY(s) - s.dino.height;
  s.onCeiling = !s.onCeiling;
  s.dino.y = Math.max(0, Math.min(maxHeight, maxHeight - s.dino.y));
  // A dino that was falling must not be thrown back to the surface it leaves
  s.dino.vy = Math.min(0, -s.dino.vy);
  s.dino.isGrounded = false;
  s.dino.isDucking = false;
  s.dino.jumpBufferTimer = 0;
  s.flipTimer = FLIP_DURATION;

  for (const pt of s.particles) {
    if (pt.kind === 'ambient') continue;
    pt.y = mirrorY(s, pt.y);
    pt.vy = -pt.vy;
  }
  for (const callout of s.callouts) callout.y = mirrorY(s, callout.y);
  soundSynth.playGravityFlip();
}

/** From -1 to 1 while the dino turns over. */
export function getFlipScale(s: EngineState): number {
  return 1 - (2 * s.flipTimer) / FLIP_DURATION;
}
