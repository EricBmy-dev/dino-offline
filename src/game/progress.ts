import { getNextStreak, recordDaily } from './daily';
import { applyRunToQuestsAndStats, evaluateAchievements, getTodayDateKey } from './quests';
import { getGhostKey, getRecordKey, withoutDaily } from './records';
import { winStars } from './stars';
import { evaluateUnlockedTitles, getDailyChallengeWorld } from './titles';
import { GameMode, GhostSample, RunStats, SavedProgress, WorldConfig } from './types';
import { WORLD_MAP, WORLDS } from './worlds';

export type ProgressPatch = Partial<SavedProgress>;

export interface RunRecord {
  best: number;
  ghost: GhostSample[];
}

/** Best score and ghost to beat. Runs with modifiers compete against their own records. */
export function getRecord(
  progress: SavedProgress,
  mode: GameMode = progress.selectedMode,
  modified: boolean = progress.selectedModifiers.length > 0
): RunRecord {
  const key = getRecordKey(mode, progress.selectedWorld);
  const standardBest =
    mode === 'relay'
      ? progress.relayHighScore
      : mode === 'daily'
        ? progress.dailyChallenge.highScore
        : (progress.highScores[progress.selectedWorld] ?? 0);
  return {
    best: modified ? (progress.modifiedScores[key] ?? 0) : standardBest,
    ghost: progress.ghostRuns[getGhostKey(key, modified)] ?? [],
  };
}

/** The world where the selected mode starts. */
export function getStartWorld(progress: SavedProgress): WorldConfig {
  if (progress.selectedMode === 'relay') return WORLDS[0];
  if (progress.selectedMode === 'daily') {
    return getDailyChallengeWorld(progress.dailyChallenge.dateKey);
  }
  return WORLD_MAP[progress.selectedWorld];
}

/** Starts a new daily challenge if the date changed, forgetting yesterday's records. */
export function rollDailyChallenge(progress: SavedProgress): ProgressPatch | null {
  const today = getTodayDateKey();
  if (progress.dailyChallenge.dateKey === today) return null;
  return {
    dailyChallenge: { dateKey: today, highScore: 0, runs: 0 },
    modifiedScores: withoutDaily(progress.modifiedScores),
    ghostRuns: withoutDaily(progress.ghostRuns),
  };
}

export interface RunOutcome {
  isNewBest: boolean;
  /** Day of the streak and its coins, for the first daily challenge of the day */
  streak: { day: number; reward: number } | null;
  /** Which stars of the world were won (0 to 2), and their coins */
  starsWon: number[];
  starCoins: number;
}

/**
 * A run on the course of a friend. Its course can be learned by heart, so it gives coins and counts
 * for the quests, but changes neither the records, the stars nor the ghosts.
 */
export function applyChallengeRun(
  saved: SavedProgress,
  stats: RunStats
): { patch: ProgressPatch; outcome: RunOutcome } {
  const totalRuns = saved.totalRuns + 1;
  const { nextDaily, nextLifetime } = applyRunToQuestsAndStats(
    saved.dailyState,
    saved.lifetimeStats,
    { ...stats, beatGhost: false }
  );
  return {
    outcome: { isNewBest: false, streak: null, starsWon: [], starCoins: 0 },
    patch: {
      totalRuns,
      coins: saved.coins + stats.totalCoinsEarned,
      dailyState: nextDaily,
      lifetimeStats: nextLifetime,
      achievements: evaluateAchievements({ ...saved, lifetimeStats: nextLifetime, totalRuns }),
      unlockedTitles: evaluateUnlockedTitles(
        saved.unlockedTitles,
        nextLifetime,
        totalRuns,
        saved.unlockedSkins,
        saved.unlockedHats,
        saved.unlockedTrails
      ),
    },
  };
}

/** Everything a finished run changes: records, stars, ghost, coins, quests, achievements, titles. */
export function applyRun(
  saved: SavedProgress,
  stats: RunStats,
  recordedGhost: GhostSample[]
): { patch: ProgressPatch; outcome: RunOutcome } {
  const progress = { ...saved, ...rollDailyChallenge(saved) };
  const modified = stats.modifiers.length > 0;
  const recordKey = getRecordKey(stats.mode, progress.selectedWorld);
  const previousBest = getRecord(progress, stats.mode, modified).best;
  const isNewBest = stats.score > previousBest;
  const best = Math.max(previousBest, stats.score);

  const {
    stars: worldStars,
    won: starsWon,
    coins: starCoins,
  } = winStars(progress.worldStars, stats, progress.highScores[stats.worldsVisited[0]] ?? 0);

  let { highScores, relayHighScore, dailyChallenge, modifiedScores, ghostRuns } = progress;
  let { dailyStreak, dailyHistory } = progress;
  if (stats.mode === 'daily') {
    dailyChallenge = { ...dailyChallenge, runs: dailyChallenge.runs + 1 };
  }
  if (modified) {
    modifiedScores = { ...modifiedScores, [recordKey]: best };
  } else if (stats.mode === 'relay') {
    relayHighScore = best;
  } else if (stats.mode === 'daily') {
    dailyChallenge = { ...dailyChallenge, highScore: best };
  } else {
    highScores = { ...highScores, [progress.selectedWorld]: best };
  }
  if (isNewBest && recordedGhost.length >= 2) {
    ghostRuns = { ...ghostRuns, [getGhostKey(recordKey, modified)]: recordedGhost };
  }

  let streak: RunOutcome['streak'] = null;
  if (stats.mode === 'daily') {
    const { dateKey, highScore } = dailyChallenge;
    dailyHistory = recordDaily(dailyHistory, dateKey, stats.worldsVisited[0], highScore);
    streak = getNextStreak(dailyStreak, dateKey);
    if (streak) {
      const { day } = streak;
      dailyStreak = { count: day, best: Math.max(dailyStreak.best, day), lastDateKey: dateKey };
    }
  }
  const bonusCoins = starCoins + (streak?.reward ?? 0);

  const totalRuns = progress.totalRuns + 1;
  const { unlockedSkins, unlockedHats, unlockedTrails } = progress;
  const { nextDaily, nextLifetime } = applyRunToQuestsAndStats(
    progress.dailyState,
    progress.lifetimeStats,
    stats
  );

  return {
    outcome: { isNewBest, streak, starsWon, starCoins },
    patch: {
      highScores,
      relayHighScore,
      dailyChallenge,
      dailyStreak,
      dailyHistory,
      worldStars,
      modifiedScores,
      ghostRuns,
      totalRuns,
      coins: progress.coins + stats.totalCoinsEarned + bonusCoins,
      dailyState: nextDaily,
      lifetimeStats: {
        ...nextLifetime,
        totalCoinsEarned: nextLifetime.totalCoinsEarned + bonusCoins,
      },
      achievements: evaluateAchievements({
        ...progress,
        lifetimeStats: nextLifetime,
        totalRuns,
        worldStars,
        dailyStreak,
      }),
      unlockedTitles: evaluateUnlockedTitles(
        progress.unlockedTitles,
        nextLifetime,
        totalRuns,
        unlockedSkins,
        unlockedHats,
        unlockedTrails
      ),
    },
  };
}
