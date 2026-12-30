import { describe, expect, it } from 'vitest';
import {
  applyRunToQuestsAndStats,
  countReadyRewards,
  createDailyState,
  createDefaultAchievements,
  createDefaultLifetimeStats,
  getTodayDateKey,
} from './quests';
import { makeRunStats } from '../test/runStats';
import { DailyQuestKind, DailyQuestProgress, RunStats, WorldId } from './types';

function playRun(stats: RunStats, quests: DailyQuestProgress[] = []) {
  return applyRunToQuestsAndStats(
    { dateKey: getTodayDateKey(), quests, worldsPlayedToday: [] },
    createDefaultLifetimeStats(),
    createDefaultAchievements(),
    stats,
    1,
    ['biome-classic'],
    ['none']
  );
}

function makeQuest(kind: DailyQuestKind, target: number, targetWorldId?: WorldId) {
  return {
    id: kind,
    kind,
    title: '',
    description: '',
    target,
    progress: 0,
    reward: 10,
    claimed: false,
    targetWorldId,
  };
}

describe('daily quests', () => {
  it('picks the same 3 different quests for a given day', () => {
    const state = createDailyState('2026-12-29');
    expect(state).toEqual(createDailyState('2026-12-29'));
    expect(new Set(state.quests.map((q) => q.kind)).size).toBe(3);
  });

  it('counts only coins picked up on the track', () => {
    const run = makeRunStats({ trackCoins: 4, coinsCollected: 25 });
    const { nextDaily, nextLifetime } = playRun(run, [makeQuest('track-coins', 12)]);
    expect(nextDaily.quests[0].progress).toBe(4);
    expect(nextLifetime.totalTrackCoins).toBe(4);
  });

  it('counts every world crossed in a relay run', () => {
    const run = makeRunStats({
      mode: 'relay',
      score: 1000,
      worldsVisited: ['classic-desert', 'volcanic-cinder', 'arctic-glacier'],
    });
    const { nextDaily, nextLifetime } = playRun(run, [
      makeQuest('worlds-today', 2),
      makeQuest('world-score', 140, 'volcanic-cinder'),
      makeQuest('world-score', 140, 'lunar-orbit'),
    ]);
    expect(nextDaily.quests.map((q) => q.progress)).toEqual([2, 140, 0]);
    expect(nextLifetime.worldsPlayed).toHaveLength(3);
    expect(nextLifetime.relayRuns).toBe(1);
    expect(nextLifetime.worldRuns['classic-desert']).toBe(0);
  });

  it('unlocks achievements and reports the rewards to claim', () => {
    const { nextDaily, nextAchievements } = playRun(makeRunStats({ score: 520 }), [
      makeQuest('single-score', 220),
    ]);
    expect(nextAchievements['first-run'].unlocked).toBe(true);
    expect(nextAchievements['score-500'].unlocked).toBe(true);
    expect(nextAchievements['score-1000'].unlocked).toBe(false);
    expect(countReadyRewards(nextDaily, nextAchievements)).toBe(4);
  });
});
