import { soundSynth } from '../audio';
import { haptics } from '../haptics';
import { spawnCallout } from './particles';
import { EngineState } from './state';

/** Ends the near-miss combo when its timer runs out. */
export function updateComboTimer(s: EngineState, dt: number) {
  if (s.nearMissCombo > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) {
      s.comboTimer = 0;
      s.nearMissCombo = 0;
      s.lastReportedCombo = 0;
      s.callbacks.onComboChange(0, s.nearMissCount, 0);
    } else {
      s.callbacks.onComboChange(s.nearMissCombo, s.nearMissCount, Math.max(0, s.comboTimer / 5.5));
    }
  }
}

export function registerNearMiss(s: EngineState) {
  s.nearMissCount += 1;
  s.nearMissCombo = Math.min(5, s.nearMissCombo + 1);
  s.maxCombo = Math.max(s.maxCombo, s.nearMissCombo);
  s.comboTimer = 5.5;

  const bonusPoints = 10 * s.nearMissCombo;
  s.distanceScore += bonusPoints;

  if (s.nearMissCombo >= 2) {
    s.runCoins += 1;
    s.callbacks.onRunCoinsChange(s.runCoins);
  }

  const label = `${s.labels.nearMiss} ×${s.nearMissCombo} +${bonusPoints}`;
  spawnCallout(s, label, s.dino.x + 28, s.groundY - s.dino.y - 58, '#FACC15');
  soundSynth.playNearMiss(s.nearMissCombo);
  haptics.nearMiss();

  if (s.nearMissCombo !== s.lastReportedCombo) {
    s.lastReportedCombo = s.nearMissCombo;
  }
  s.callbacks.onComboChange(s.nearMissCombo, s.nearMissCount, 1);
}
