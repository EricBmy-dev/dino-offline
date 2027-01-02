import { countStars, TOTAL_STARS } from './stars';
import {
  AchievementId,
  AchievementProgress,
  DailyQuestProgress,
  DailyQuestState,
  HatId,
  LifetimeStats,
  RunStats,
  SavedProgress,
  SkinId,
  TrailId,
  WorldId,
} from './types';
import { WORLD_MAP, WORLDS } from './worlds';

/** Everything the achievements look at. */
export type AchievementSource = Pick<
  SavedProgress,
  | 'lifetimeStats'
  | 'totalRuns'
  | 'unlockedSkins'
  | 'unlockedHats'
  | 'unlockedTrails'
  | 'worldStars'
  | 'dailyStreak'
>;

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
  reward: number;
  getValue: (progress: AchievementSource) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-run',
    title: 'First Steps',
    description: 'Complete your first run in any world',
    target: 1,
    reward: 10,
    getValue: ({ totalRuns }) => totalRuns,
  },
  {
    id: 'score-100',
    title: 'Century Sprinter',
    description: 'Reach a score of 100 in a single run',
    target: 100,
    reward: 15,
    getValue: ({ lifetimeStats }) => lifetimeStats.bestSingleScore,
  },
  {
    id: 'score-500',
    title: 'Skyline Survivor',
    description: 'Reach a score of 500 in a single run',
    target: 500,
    reward: 35,
    getValue: ({ lifetimeStats }) => lifetimeStats.bestSingleScore,
  },
  {
    id: 'score-1000',
    title: 'Apex Legend',
    description: 'Reach a score of 1,000 in a single run',
    target: 1000,
    reward: 65,
    getValue: ({ lifetimeStats }) => lifetimeStats.bestSingleScore,
  },
  {
    id: 'all-worlds',
    title: 'Biome Explorer',
    description: 'Complete at least one run in every world',
    target: WORLDS.length,
    reward: 40,
    getValue: ({ lifetimeStats }) => lifetimeStats.worldsPlayed.length,
  },
  {
    id: 'coins-50',
    title: 'Track Collector',
    description: 'Pick up 50 coins directly on the track',
    target: 50,
    reward: 25,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalTrackCoins,
  },
  {
    id: 'obstacles-150',
    title: 'Hurdle Master',
    description: 'Clear 150 total obstacles across runs',
    target: 150,
    reward: 30,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalObstaclesCleared,
  },
  {
    id: 'cosmetics-3',
    title: 'Dressed to Dash',
    description: 'Unlock 3 extra skins or hats',
    target: 3,
    reward: 30,
    getValue: (progress) =>
      getUnlockedCosmeticCount(
        progress.unlockedSkins,
        progress.unlockedHats,
        progress.unlockedTrails
      ),
  },
  {
    id: 'stars-7',
    title: 'Stargazer',
    description: 'Win 7 world stars',
    target: 7,
    reward: 40,
    getValue: ({ worldStars }) => countStars(worldStars),
  },
  {
    id: 'stars-21',
    title: 'Full Constellation',
    description: 'Win every world star',
    target: TOTAL_STARS,
    reward: 150,
    getValue: ({ worldStars }) => countStars(worldStars),
  },
  {
    id: 'streak-3',
    title: 'Regular Runner',
    description: 'Play the daily run 3 days in a row',
    target: 3,
    reward: 25,
    getValue: ({ dailyStreak }) => dailyStreak.best,
  },
  {
    id: 'streak-7',
    title: 'Full Week',
    description: 'Play the daily run 7 days in a row',
    target: 7,
    reward: 60,
    getValue: ({ dailyStreak }) => dailyStreak.best,
  },
  {
    id: 'daily-10',
    title: 'Daily Habit',
    description: 'Finish 10 daily runs',
    target: 10,
    reward: 30,
    getValue: ({ lifetimeStats }) => lifetimeStats.dailyRuns,
  },
  {
    id: 'boss-1',
    title: 'Alpha Tamer',
    description: 'Defeat the Alpha Boss',
    target: 1,
    reward: 70,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalBossesDefeated ?? 0,
  },
  {
    id: 'frenzies-10',
    title: 'Storm Rider',
    description: 'Survive 10 frenzies across runs',
    target: 10,
    reward: 45,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalFrenziesCleared,
  },
  {
    id: 'near-misses-100',
    title: 'Daredevil',
    description: 'Graze 100 obstacles across runs',
    target: 100,
    reward: 35,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalNearMisses,
  },
  {
    id: 'combo-10',
    title: 'Chain Reaction',
    description: 'Reach a ×10 combo',
    target: 10,
    reward: 50,
    getValue: ({ lifetimeStats }) => lifetimeStats.bestCombo,
  },
  {
    id: 'relay-900',
    title: 'Globetrotter',
    description: 'Score 900 in a single Tour du Monde',
    target: 900,
    reward: 50,
    getValue: ({ lifetimeStats }) => lifetimeStats.bestRelayScore,
  },
  {
    id: 'power-ups-20',
    title: 'Bubble Popper',
    description: 'Pick up 20 power-ups on the track',
    target: 20,
    reward: 30,
    getValue: ({ lifetimeStats }) => lifetimeStats.totalPowerUps ?? 0,
  },
];

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return getDateKey(new Date());
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createDailyState(dateKey: string = getTodayDateKey()): DailyQuestState {
  const seed = hashDateKey(dateKey);
  const featuredWorld = WORLDS[seed % WORLDS.length];

  const pool: DailyQuestProgress[] = [
    {
      id: `${dateKey}-single-score`,
      kind: 'single-score',
      title: 'High Velocity',
      description: 'Score 220 or more in a single run',
      target: 220,
      progress: 0,
      reward: 18,
      claimed: false,
    },
    {
      id: `${dateKey}-track-coins`,
      kind: 'track-coins',
      title: 'Gold Rush',
      description: 'Collect 12 track coins today',
      target: 12,
      progress: 0,
      reward: 16,
      claimed: false,
    },
    {
      id: `${dateKey}-clear-obstacles`,
      kind: 'clear-obstacles',
      title: 'Clean Stride',
      description: 'Clear 25 obstacles today',
      target: 25,
      progress: 0,
      reward: 16,
      claimed: false,
    },
    {
      id: `${dateKey}-total-score`,
      kind: 'total-score',
      title: 'Daily Marathon',
      description: 'Accumulate 550 total score today',
      target: 550,
      progress: 0,
      reward: 20,
      claimed: false,
    },
    {
      id: `${dateKey}-worlds-today`,
      kind: 'worlds-today',
      title: 'Horizon Hopper',
      description: 'Run in 2 different worlds today',
      target: 2,
      progress: 0,
      reward: 18,
      claimed: false,
    },
    {
      id: `${dateKey}-world-score`,
      kind: 'world-score',
      title: `${featuredWorld.name} Tour`,
      description: `Score 140+ in ${featuredWorld.name}`,
      target: 140,
      progress: 0,
      reward: 22,
      claimed: false,
      targetWorldId: featuredWorld.id,
    },
  ];

  // Deterministically pick 3 distinct quests for the day
  const picked: DailyQuestProgress[] = [];
  const remaining = [...pool];
  let cur = seed;
  for (let i = 0; i < 3; i++) {
    cur = (Math.imul(cur, 1664525) + 1013904223) >>> 0;
    const idx = cur % remaining.length;
    picked.push(remaining.splice(idx, 1)[0]);
  }

  return {
    dateKey,
    quests: picked,
    worldsPlayedToday: [],
  };
}

export function createDefaultAchievements(): Record<AchievementId, AchievementProgress> {
  return Object.fromEntries(
    ACHIEVEMENTS.map(({ id }) => [id, { unlocked: false, claimed: false }])
  ) as Record<AchievementId, AchievementProgress>;
}

export function createDefaultWorldRuns(): Record<WorldId, number> {
  return {
    'classic-desert': 0,
    'volcanic-cinder': 0,
    'arctic-glacier': 0,
    'kyoto-dusk': 0,
    'lunar-orbit': 0,
    'primal-jungle': 0,
    'sunken-reef': 0,
  };
}

export function createDefaultLifetimeStats(): LifetimeStats {
  return {
    totalObstaclesCleared: 0,
    totalTrackCoins: 0,
    bestSingleScore: 0,
    worldsPlayed: [],
    totalScore: 0,
    totalNearMisses: 0,
    bestCombo: 0,
    totalCoinsEarned: 0,
    peakSpeed: 0,
    peakMultiplier: 1,
    relayRuns: 0,
    worldRuns: createDefaultWorldRuns(),
    totalFrenziesCleared: 0,
    totalGhostsBeaten: 0,
    dailyRuns: 0,
    bestRelayScore: 0,
    bestDailyScore: 0,
    totalEventsCleared: 0,
    totalBossesDefeated: 0,
    totalPowerUps: 0,
  };
}

export function ensureCurrentDailyState(state?: DailyQuestState): DailyQuestState {
  const today = getTodayDateKey();
  if (!state || state.dateKey !== today || !Array.isArray(state.quests) || state.quests.length === 0) {
    return createDailyState(today);
  }
  return {
    dateKey: state.dateKey,
    quests: state.quests.map((q) => ({
      ...q,
      title:
        q.targetWorldId && WORLD_MAP[q.targetWorldId]
          ? `${WORLD_MAP[q.targetWorldId].name} Tour`
          : q.title,
    })),
    worldsPlayedToday: Array.isArray(state.worldsPlayedToday) ? state.worldsPlayedToday : [],
  };
}

export function getUnlockedCosmeticCount(
  unlockedSkins: SkinId[],
  unlockedHats: HatId[],
  unlockedTrails: TrailId[] = []
): number {
  const extraSkins = unlockedSkins.filter((s) => s !== 'biome-classic').length;
  const extraHats = unlockedHats.filter((h) => h !== 'none').length;
  const extraTrails = unlockedTrails.filter((t) => t !== 'none').length;
  return extraSkins + extraHats + extraTrails;
}

/** Unlocks the achievements whose target is reached. */
export function evaluateAchievements(
  progress: AchievementSource & Pick<SavedProgress, 'achievements'>
): Record<AchievementId, AchievementProgress> {
  return Object.fromEntries(
    ACHIEVEMENTS.map(({ id, target, getValue }) => {
      const { unlocked = false, claimed = false } = progress.achievements[id] ?? {};
      return [id, { unlocked: unlocked || getValue(progress) >= target, claimed }];
    })
  ) as Record<AchievementId, AchievementProgress>;
}

export function applyRunToQuestsAndStats(
  dailyState: DailyQuestState,
  lifetimeStats: LifetimeStats,
  stats: RunStats
): { nextDaily: DailyQuestState; nextLifetime: LifetimeStats } {
  const currentDaily = ensureCurrentDailyState(dailyState);
  // A relay run goes through several worlds
  const worldsToday = Array.from(
    new Set([...currentDaily.worldsPlayedToday, ...stats.worldsVisited])
  );

  const nextQuests = currentDaily.quests.map((q) => {
    let nextProgress = q.progress;

    switch (q.kind) {
      case 'single-score':
        nextProgress = Math.max(q.progress, stats.score);
        break;
      case 'total-score':
        nextProgress = Math.min(q.target, q.progress + stats.score);
        break;
      case 'track-coins':
        nextProgress = Math.min(q.target, q.progress + stats.trackCoins);
        break;
      case 'clear-obstacles':
        nextProgress = Math.min(q.target, q.progress + stats.obstaclesCleared);
        break;
      case 'worlds-today':
        nextProgress = Math.min(q.target, worldsToday.length);
        break;
      case 'world-score':
        if (q.targetWorldId && stats.worldsVisited.includes(q.targetWorldId)) {
          nextProgress = Math.max(q.progress, stats.score);
        }
        break;
    }

    return { ...q, progress: Math.min(q.target, nextProgress) };
  });

  const nextDaily: DailyQuestState = {
    dateKey: currentDaily.dateKey,
    quests: nextQuests,
    worldsPlayedToday: worldsToday,
  };

  const worldsPlayed = Array.from(
    new Set([...lifetimeStats.worldsPlayed, ...stats.worldsVisited])
  );

  const nextWorldRuns: Record<WorldId, number> = {
    ...createDefaultWorldRuns(),
    ...(lifetimeStats.worldRuns ?? {}),
  };
  if (stats.mode === 'world') {
    const [worldId] = stats.worldsVisited;
    nextWorldRuns[worldId] = (nextWorldRuns[worldId] ?? 0) + 1;
  }

  const nextLifetime: LifetimeStats = {
    totalObstaclesCleared: lifetimeStats.totalObstaclesCleared + stats.obstaclesCleared,
    totalTrackCoins: lifetimeStats.totalTrackCoins + stats.trackCoins,
    bestSingleScore: Math.max(lifetimeStats.bestSingleScore, stats.score),
    worldsPlayed,
    totalScore: (lifetimeStats.totalScore ?? 0) + stats.score,
    totalNearMisses: (lifetimeStats.totalNearMisses ?? 0) + stats.nearMissCount,
    bestCombo: Math.max(lifetimeStats.bestCombo ?? 0, stats.maxCombo),
    totalCoinsEarned: (lifetimeStats.totalCoinsEarned ?? 0) + stats.totalCoinsEarned,
    peakSpeed: Math.max(lifetimeStats.peakSpeed ?? 0, stats.peakSpeed),
    peakMultiplier: Math.max(lifetimeStats.peakMultiplier ?? 1, stats.peakMultiplier),
    relayRuns: (lifetimeStats.relayRuns ?? 0) + (stats.mode === 'relay' ? 1 : 0),
    worldRuns: nextWorldRuns,
    totalFrenziesCleared: (lifetimeStats.totalFrenziesCleared ?? 0) + stats.frenziesCleared,
    totalGhostsBeaten: (lifetimeStats.totalGhostsBeaten ?? 0) + (stats.beatGhost ? 1 : 0),
    dailyRuns: (lifetimeStats.dailyRuns ?? 0) + (stats.mode === 'daily' ? 1 : 0),
    bestRelayScore: Math.max(
      lifetimeStats.bestRelayScore ?? 0,
      stats.mode === 'relay' ? stats.score : 0
    ),
    bestDailyScore: Math.max(
      lifetimeStats.bestDailyScore ?? 0,
      stats.mode === 'daily' ? stats.score : 0
    ),
    totalEventsCleared: (lifetimeStats.totalEventsCleared ?? 0) + stats.eventsCleared,
    totalBossesDefeated: (lifetimeStats.totalBossesDefeated ?? 0) + stats.bossesDefeated,
    totalPowerUps: (lifetimeStats.totalPowerUps ?? 0) + stats.powerUpsCollected,
  };

  return { nextDaily, nextLifetime };
}

export function countReadyRewards(
  dailyState: DailyQuestState,
  achievements: Record<AchievementId, AchievementProgress>
): number {
  const readyQuests = dailyState.quests.filter(
    (q) => q.progress >= q.target && !q.claimed
  ).length;
  const readyAch = Object.values(achievements).filter(
    (a) => a.unlocked && !a.claimed
  ).length;
  return readyQuests + readyAch;
}
