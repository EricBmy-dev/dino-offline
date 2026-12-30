import { describe, expect, it } from 'vitest';
import { makeRunStats } from '../test/runStats';
import { getNextGoals } from './nextGoals';
import { applyRun } from './progress';
import { countStars, winStars } from './stars';
import { createDefaultProgress, hydrateProgress } from './storage';

describe('stars', () => {
  it('wins each star once, with its coins', () => {
    const run = makeRunStats({ score: 260, trackCoins: 20 });
    const first = winStars({}, run, 0);
    expect(first).toMatchObject({ won: [0, 1], coins: 40 });
    expect(winStars(first.stars, run, 260)).toMatchObject({ won: [], coins: 0 });
    expect(countStars(first.stars)).toBe(2);
  });

  it('counts a record set before the stars existed, for the score goals only', () => {
    expect(winStars({}, makeRunStats({ score: 10 }), 900).won).toEqual([0, 2]);
  });

  it('only counts runs in a chosen world', () => {
    expect(winStars({}, makeRunStats({ mode: 'relay', score: 5000 }), 0).won).toEqual([]);
  });
});

describe('next goals', () => {
  it('puts the closest goal first and leaves out what is done', () => {
    const progress = createDefaultProgress();
    progress.highScores['classic-desert'] = 1000;
    const stats = makeRunStats({ score: 500 });
    const { patch } = applyRun(progress, stats, []);
    const goals = getNextGoals({ ...progress, ...patch }, stats, 10);
    const ratios = goals.map((goal) => goal.ratio);
    expect(ratios).toEqual([...ratios].sort((a, b) => b - a));
    expect(ratios.every((ratio) => ratio > 0 && ratio < 1)).toBe(true);
    expect(goals).toContainEqual({ kind: 'record', missing: 501, ratio: 500 / 1001 });
    // The old record already gave both score stars
    expect(goals.some((goal) => goal.kind === 'star')).toBe(false);
  });

  it('leaves out goals that are still far away', () => {
    const progress = createDefaultProgress();
    progress.highScores['classic-desert'] = 1000;
    const goals = getNextGoals(progress, makeRunStats({ score: 100 }), 10);
    expect(goals.some((goal) => goal.kind === 'record')).toBe(false);
  });
});

describe('older saves', () => {
  it('keep their settings and skip the tutorial', () => {
    const old = { ...createDefaultProgress(), totalRuns: 4, musicOn: false } as Record<string, unknown>;
    for (const key of ['musicVolume', 'effectsVolume', 'vibrationOn', 'tutorialDone', 'dailyStreak', 'dailyHistory', 'worldStars']) {
      delete old[key];
    }
    expect(hydrateProgress(old)).toMatchObject({
      musicVolume: 0,
      effectsVolume: 1,
      vibrationOn: true,
      tutorialDone: true,
      dailyStreak: { count: 0, best: 0 },
      dailyHistory: [],
      worldStars: {},
    });
  });

  it('survive damaged values', () => {
    const damaged = {
      ...createDefaultProgress(),
      musicVolume: 7,
      dailyStreak: { count: 'x' },
      dailyHistory: [null, { dateKey: '2027-01-01', worldId: 'nowhere', score: 3 }],
      worldStars: { 'lunar-orbit': 'yes', 'classic-desert': [true] },
    } as never;
    expect(hydrateProgress(damaged)).toMatchObject({
      musicVolume: 1,
      dailyStreak: { count: 0 },
      dailyHistory: [],
      worldStars: { 'classic-desert': [true, false, false] },
    });
  });
});
