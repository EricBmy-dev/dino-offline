import { soundSynth } from '../audio';
import { FRENZY_ACTIVE_DURATION, FRENZY_STEP_SCORE, FRENZY_WARNING_DURATION } from './constants';
import { spawnCallout, spawnParticle } from './particles';
import { EngineState } from './state';

/** A rush wave every 600 points; waits while a special event is running. */
export function updateFrenzy(s: EngineState, dt: number, courseProgress: number) {
  if (
    s.frenzyPhase === 'none' &&
    s.specialEventPhase === 'none' &&
    courseProgress >= s.nextFrenzyScore
  ) {
    s.frenzyPhase = 'warning';
    s.frenzyTimer = FRENZY_WARNING_DURATION;
    soundSynth.playFrenzyWarning();
    s.callbacks.onFrenzyChange('warning', 1, s.frenzyWaveCount + 1);
  } else if (s.frenzyPhase === 'warning') {
    s.frenzyTimer -= dt;
    if (s.frenzyTimer <= 0) {
      s.frenzyPhase = 'active';
      s.frenzyTimer = FRENZY_ACTIVE_DURATION;
      s.frenzyWaveCount += 1;
      s.flashAlpha = 0.2;
      soundSynth.playBiomeShift();
      s.callbacks.onFrenzyChange('active', 1, s.frenzyWaveCount);
    } else {
      s.callbacks.onFrenzyChange(
        'warning',
        Math.max(0, s.frenzyTimer / FRENZY_WARNING_DURATION),
        s.frenzyWaveCount + 1,
      );
    }
  } else if (s.frenzyPhase === 'active') {
    s.frenzyTimer -= dt;
    if (s.frenzyTimer <= 0) {
      s.frenzyPhase = 'none';
      s.frenzyTimer = 0;
      s.frenziesCleared += 1;
      s.nextFrenzyScore = Math.max(
        s.nextFrenzyScore + FRENZY_STEP_SCORE,
        (Math.floor(s.getCourseProgress() / FRENZY_STEP_SCORE) + 1) * FRENZY_STEP_SCORE,
      );
      s.distanceScore += 75;
      s.runCoins += 6;
      s.frenzyBonusCoins += 6;
      s.callbacks.onRunCoinsChange(s.runCoins);
      s.callbacks.onFrenzyChange('none', 0, s.frenzyWaveCount);
      spawnCallout(
        s,
        `${s.labels.frenzyCleared} +6`,
        s.dino.x + 36,
        s.groundY - s.dino.y - 72,
        '#FDE047',
      );
      soundSynth.playFrenzyClear();
      for (let p = 0; p < 12; p++) {
        const ang = (Math.PI * 2 * p) / 12;
        spawnParticle(
          s,
          s.dino.x + 22,
          s.groundY - s.dino.y - 24,
          Math.cos(ang) * 140,
          Math.sin(ang) * 140 - 40,
          4,
          0.42,
          p % 2 === 0 ? '#FDE047' : '#F59E0B',
          'burst',
        );
      }
    } else {
      s.callbacks.onFrenzyChange(
        'active',
        Math.max(0, s.frenzyTimer / FRENZY_ACTIVE_DURATION),
        s.frenzyWaveCount,
      );
    }
  }
}
