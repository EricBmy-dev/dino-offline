import { soundSynth } from '../audio';
import { EngineState } from './state';

/** Announces the speed tier when it changes. */
export function reportDifficulty(s: EngineState, nextTier: number, effectiveSpeed: number) {
  const roundedMult = Math.round((effectiveSpeed / s.world.baseSpeed) * 10) / 10;
  if (nextTier !== s.difficultyTier || roundedMult !== s.lastReportedMult) {
    s.difficultyTier = nextTier;
    s.lastReportedMult = roundedMult;
    s.callbacks.onDifficultyChange(nextTier, roundedMult);
  }
}

/** Day/night cycle, chime every 100 points and score display. */
export function updateScore(s: EngineState, dt: number, score: number) {
  // Classic day/night cycle every 700 points
  if (s.world.hasDayNightCycle) {
    const cyclePos = score % 950;
    const targetNight = cyclePos >= 700 ? 1 : 0;
    s.nightBlend += (targetNight - s.nightBlend) * Math.min(1, dt * 2.5);
  } else {
    s.nightBlend = 0;
  }

  // Milestone chime every 100 points
  const currentHundred = Math.floor(score / 100);
  if (currentHundred > s.lastMilestoneHundred && score >= 100) {
    s.lastMilestoneHundred = currentHundred;
    s.milestoneFlashTimer = 1.05;
    soundSynth.playMilestone();
  }
  if (s.milestoneFlashTimer > 0) {
    s.milestoneFlashTimer = Math.max(0, s.milestoneFlashTimer - dt);
  }

  if (score !== s.lastReportedScore) {
    s.lastReportedScore = score;
    s.callbacks.onScoreChange(score, s.milestoneFlashTimer > 0);
  }
}
