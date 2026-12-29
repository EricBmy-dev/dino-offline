import { GHOST_SAMPLE_STEP, MAX_GHOST_SAMPLES } from './constants';
import { spawnCallout } from './particles';
import { EngineState } from './state';

export function sampleGhost(
  s: EngineState,
  timeSec: number,
): { d: number; y: number; duck: boolean } | null {
  const arr = s.ghostPlayback;
  if (arr.length < 2) return null;
  const rawIdx = timeSec / GHOST_SAMPLE_STEP;
  const idx = Math.floor(rawIdx);
  if (idx >= arr.length - 1) {
    const last = arr[arr.length - 1];
    const prev = arr[arr.length - 2];
    const extraSteps = rawIdx - (arr.length - 1);
    const stepDist = last.d - prev.d;
    return {
      d: last.d + stepDist * extraSteps,
      y: last.y,
      duck: Boolean(last.duck),
    };
  }
  const frac = rawIdx - idx;
  const a = arr[idx];
  const b = arr[idx + 1];
  return {
    d: a.d + (b.d - a.d) * frac,
    y: a.y + (b.y - a.y) * frac,
    duck: Boolean(a.duck),
  };
}

/** Records the current run and tells when it overtakes the ghost. */
export function updateGhost(s: EngineState, dt: number) {
  s.ghostSampleAccum += dt;
  if (s.ghostSampleAccum >= GHOST_SAMPLE_STEP && s.ghostRecording.length < MAX_GHOST_SAMPLES) {
    s.ghostSampleAccum -= GHOST_SAMPLE_STEP;
    s.ghostRecording.push({
      d: Math.round(s.scrollDist),
      y: Math.round(s.dino.y),
      ...(s.dino.isDucking ? { duck: true } : {}),
    });
  }

  const ghostState = sampleGhost(s, s.runTimeSec);
  if (ghostState) {
    const isGhostAhead = ghostState.d > s.scrollDist + 6;
    if (s.wasGhostAhead === true && !isGhostAhead && s.runTimeSec > 2.5) {
      spawnCallout(s, s.labels.overtake, s.dino.x + 28, s.groundY - s.dino.y - 68, '#38BDF8');
    }
    s.wasGhostAhead = isGhostAhead;
  }
}
