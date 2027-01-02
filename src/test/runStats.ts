import { RunStats } from '../game/types';

export function makeRunStats(overrides: Partial<RunStats> = {}): RunStats {
  return {
    mode: 'world',
    score: 0,
    obstaclesCleared: 0,
    peakSpeed: 420,
    peakMultiplier: 1,
    difficultyTier: 1,
    isNewBest: false,
    coinsCollected: 0,
    trackCoins: 0,
    distanceBonusCoins: 0,
    totalCoinsEarned: 0,
    nearMissCount: 0,
    maxCombo: 0,
    worldsVisited: ['classic-desert'],
    frenziesCleared: 0,
    frenzyBonusCoins: 0,
    beatGhost: false,
    eventsCleared: 0,
    bossesDefeated: 0,
    modifiers: [],
    powerUpsCollected: 0,
    courseSeed: 1234,
    ...overrides,
  };
}
