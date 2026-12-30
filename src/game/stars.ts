import { RunStats, WorldId } from './types';
import { WORLDS } from './worlds';

export type StarGoalKind =
  | 'score'
  | 'coins'
  | 'near-misses'
  | 'combo'
  | 'obstacles'
  | 'frenzies'
  | 'starfalls'
  | 'bosses';

export interface StarGoal {
  kind: StarGoalKind;
  target: number;
}

export type StarGoals = [StarGoal, StarGoal, StarGoal];

/** Three goals per world, each to reach within a single run in that world. */
export const STAR_GOALS: Record<WorldId, StarGoals> = {
  'classic-desert': [
    { kind: 'score', target: 250 },
    { kind: 'coins', target: 20 },
    { kind: 'score', target: 800 },
  ],
  'volcanic-cinder': [
    { kind: 'score', target: 300 },
    { kind: 'near-misses', target: 4 },
    { kind: 'frenzies', target: 1 },
  ],
  'arctic-glacier': [
    { kind: 'score', target: 300 },
    { kind: 'obstacles', target: 50 },
    { kind: 'score', target: 900 },
  ],
  'kyoto-dusk': [
    { kind: 'score', target: 300 },
    { kind: 'coins', target: 35 },
    { kind: 'near-misses', target: 8 },
  ],
  'lunar-orbit': [
    { kind: 'score', target: 350 },
    { kind: 'combo', target: 3 },
    { kind: 'score', target: 1000 },
  ],
  'primal-jungle': [
    { kind: 'score', target: 350 },
    { kind: 'near-misses', target: 6 },
    { kind: 'starfalls', target: 1 },
  ],
  'sunken-reef': [
    { kind: 'score', target: 400 },
    { kind: 'coins', target: 50 },
    { kind: 'bosses', target: 1 },
  ],
};

export const STAR_REWARDS = [15, 25, 40];
export const TOTAL_STARS = WORLDS.length * 3;

export type StarMap = Partial<Record<WorldId, boolean[]>>;

export function getStars(stars: StarMap, worldId: WorldId): boolean[] {
  return [0, 1, 2].map((index) => stars[worldId]?.[index] === true);
}

export function countStars(stars: StarMap): number {
  return WORLDS.reduce((sum, { id }) => sum + getStars(stars, id).filter(Boolean).length, 0);
}

function getGoalValue(kind: StarGoalKind, stats: RunStats): number {
  switch (kind) {
    case 'score':
      return stats.score;
    case 'coins':
      return stats.trackCoins;
    case 'near-misses':
      return stats.nearMissCount;
    case 'combo':
      return stats.maxCombo;
    case 'obstacles':
      return stats.obstaclesCleared;
    case 'frenzies':
      return stats.frenziesCleared;
    case 'starfalls':
      return stats.eventsCleared - stats.bossesDefeated;
    case 'bosses':
      return stats.bossesDefeated;
  }
}

/**
 * The stars a run wins. `previousBest` counts for the score goals, so that records set before the
 * stars existed are not lost.
 */
export function winStars(
  stars: StarMap,
  stats: RunStats,
  previousBest: number
): { stars: StarMap; won: number[]; coins: number } {
  if (stats.mode !== 'world') return { stars, won: [], coins: 0 };
  const worldId = stats.worldsVisited[0];
  const current = getStars(stars, worldId);
  const won = STAR_GOALS[worldId].flatMap(({ kind, target }, index) => {
    const value = getGoalValue(kind, stats);
    const reached = kind === 'score' ? Math.max(value, previousBest) : value;
    return !current[index] && reached >= target ? [index] : [];
  });
  return {
    stars: { ...stars, [worldId]: current.map((has, index) => has || won.includes(index)) },
    won,
    coins: won.reduce((sum, index) => sum + STAR_REWARDS[index], 0),
  };
}
