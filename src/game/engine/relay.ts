import { soundSynth } from '../audio';
import { WORLDS } from '../worlds';
import { RELAY_STEP_SCORE } from './constants';
import { setHazardAlert } from './hazards';
import { clearAmbientParticles } from './particles';
import { EngineState } from './state';

/** Moves on to the next world every 450 points ("Tour du Monde"). */
export function updateRelay(s: EngineState, score: number) {
  if (s.mode !== 'relay') return;
  const targetStep = Math.floor(score / RELAY_STEP_SCORE);
  const targetIdx = targetStep % WORLDS.length;
  if (targetIdx !== s.relayIndex) {
    s.relayIndex = targetIdx;
    s.world = WORLDS[targetIdx];
    if (!s.worldsVisited.includes(s.world.id)) {
      s.worldsVisited.push(s.world.id);
    }
    soundSynth.setPitchScale(s.world.audioPitchOffset);
    soundSynth.playBiomeShift();
    s.flashAlpha = 0.22;
    s.biomeBannerAlpha = 1.65;
    s.weatherAlertTimer = 0;
    setHazardAlert(s, 'none');
    clearAmbientParticles(s);
    s.callbacks.onActiveWorldChange(s.world);
  }
}
