import { getRecord } from './progress';
import { ACHIEVEMENTS, getUnlockedCosmeticCount } from './quests';
import { getStars, STAR_GOALS } from './stars';
import { AchievementId, DailyQuestProgress, RunStats, SavedProgress } from './types';

/** Below this, a goal is too far away to be encouraging. */
const MIN_RATIO = 0.25;

export type NextGoal = { ratio: number } & (
  | { kind: 'record'; missing: number }
  | { kind: 'star'; missing: number }
  | { kind: 'quest'; quest: DailyQuestProgress }
  | { kind: 'achievement'; id: AchievementId; value: number; target: number }
);

/** What the player is closest to after a run, nearest first. `progress` already includes the run. */
export function getNextGoals(progress: SavedProgress, stats: RunStats, limit = 2): NextGoal[] {
  const goals: NextGoal[] = [];
  const { score } = stats;

  const { best } = getRecord(progress, stats.mode, stats.modifiers.length > 0);
  if (!stats.isNewBest && best > 0) {
    goals.push({ kind: 'record', missing: best - score + 1, ratio: score / (best + 1) });
  }

  if (stats.mode === 'world') {
    const worldId = stats.worldsVisited[0];
    const stars = getStars(progress.worldStars, worldId);
    const next = STAR_GOALS[worldId].find(
      ({ kind, target }, index) => kind === 'score' && !stars[index] && target > score
    );
    if (next) {
      goals.push({ kind: 'star', missing: next.target - score, ratio: score / next.target });
    }
  }

  for (const quest of progress.dailyState.quests) {
    const ratio = quest.progress / quest.target;
    if (ratio > 0 && ratio < 1) goals.push({ kind: 'quest', quest, ratio });
  }

  const cosmetics = getUnlockedCosmeticCount(
    progress.unlockedSkins,
    progress.unlockedHats,
    progress.unlockedTrails
  );
  for (const { id, target, getValue } of ACHIEVEMENTS) {
    if (progress.achievements[id]?.unlocked) continue;
    const value = getValue(progress.lifetimeStats, progress.totalRuns, cosmetics);
    if (value > 0 && value < target) {
      goals.push({ kind: 'achievement', id, value, target, ratio: value / target });
    }
  }

  return goals
    .filter(({ ratio }) => ratio >= MIN_RATIO)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, limit);
}
