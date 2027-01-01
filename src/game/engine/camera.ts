import { LOOKAHEAD, MAX_DINO_X, MIN_DINO_X } from './constants';
import { EngineState } from './state';

/** Fits the canvas to its container and keeps the same view distance on every screen. */
export function resize(s: EngineState) {
  const rect = s.canvas.parentElement?.getBoundingClientRect();
  const cssWidth = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
  const cssHeight = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
  s.dpr = Math.min(window.devicePixelRatio || 1, 2);

  s.canvas.width = Math.floor(cssWidth * s.dpr);
  s.canvas.height = Math.floor(cssHeight * s.dpr);
  s.canvas.style.width = `${cssWidth}px`;
  s.canvas.style.height = `${cssHeight}px`;

  // width/height are in game units: wide screens show more behind the dino, never more ahead
  s.width = Math.max(MIN_DINO_X + LOOKAHEAD, Math.min(MAX_DINO_X + LOOKAHEAD, cssWidth));
  s.viewScale = cssWidth / s.width;
  s.height = cssHeight / s.viewScale;
  s.groundY = Math.round(s.height * 0.74);

  // Everything on the track is placed relative to the dino: move it all together
  const shift = s.width - LOOKAHEAD - s.dino.x;
  s.dino.x += shift;
  for (const list of [s.obstacles, s.coins, s.hazards, s.callouts, s.powerUps]) {
    for (const item of list) item.x += shift;
  }
  s.alphaBoss.x += shift;
  if (s.gravityPortal) s.gravityPortal.x += shift;
}
