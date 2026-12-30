import { describe, expect, it } from 'vitest';
import { makeRunStats } from '../test/runStats';
import { applyRun, getRecord } from './progress';
import { getTodayDateKey } from './quests';
import { buyShield, claimRewards, pickHat, tintHat } from './shop';
import { createDefaultProgress } from './storage';
import { SavedProgress } from './types';

const ghost = [
  { d: 0, y: 0 },
  { d: 9, y: 0 },
];
const makeProgress = (overrides: Partial<SavedProgress> = {}): SavedProgress => ({
  ...createDefaultProgress(),
  ...overrides,
});

describe('records', () => {
  it('keeps the record and its ghost when the score is lower', () => {
    const progress = makeProgress({
      selectedMode: 'relay',
      relayHighScore: 300,
      ghostRuns: { relay: ghost },
    });
    const run = makeRunStats({ mode: 'relay', score: 200 });
    const { patch, outcome } = applyRun(progress, run, [...ghost, { d: 20, y: 0 }]);
    expect(outcome.isNewBest).toBe(false);
    expect(getRecord({ ...progress, ...patch })).toEqual({ best: 300, ghost });
  });

  it('starts from zero when the daily challenge changed since the last run', () => {
    const progress = makeProgress({
      selectedMode: 'daily',
      dailyChallenge: { dateKey: '2020-01-01', highScore: 900, runs: 5 },
      ghostRuns: { daily: ghost },
    });
    const { patch, outcome } = applyRun(progress, makeRunStats({ mode: 'daily', score: 40 }), []);
    expect(outcome.isNewBest).toBe(true);
    expect(patch.dailyChallenge).toEqual({ dateKey: getTodayDateKey(), highScore: 40, runs: 1 });
    expect(patch.ghostRuns).toEqual({});
  });
});

describe('shop', () => {
  it('unlocks the matching achievements and titles', () => {
    const progress = makeProgress({ coins: 500 });
    const patch = pickHat(progress, 'tophat')!;
    expect(patch.selectedHat).toBe('tophat');
    expect(patch.unlockedHats).toContain('tophat');
    expect(patch.coins).toBeLessThan(500);
    expect(patch.achievements).toBeDefined();
  });

  it('stops at 3 shields', () => {
    expect(buyShield(makeProgress({ coins: 100, shieldCharges: 2 }))).toEqual({
      coins: 80,
      shieldCharges: 3,
    });
    expect(buyShield(makeProgress({ coins: 100, shieldCharges: 3 }))).toBeNull();
    expect(buyShield(makeProgress({ coins: 19 }))).toBeNull();
  });

  it('only tints unlocked hats', () => {
    expect(tintHat(makeProgress(), 'tophat', '#ff0000')).toBeNull();
    const progress = makeProgress({ unlockedHats: ['none', 'tophat'] });
    const patch = tintHat(progress, 'tophat', '#ff0000')!;
    expect(patch.hatTints?.tophat?.toLowerCase()).toBe('#ff0000');
    expect(tintHat({ ...progress, ...patch }, 'tophat', null)).toEqual({ hatTints: {} });
  });

  it('never pays a reward twice', () => {
    const progress = makeProgress();
    const run = applyRun(progress, makeRunStats({ score: 120 }), []);
    const played = { ...progress, ...run.patch };
    const one = claimRewards(played, { achievementId: 'first-run' })!;
    const afterOne = { ...played, ...one };
    expect(afterOne.coins).toBeGreaterThan(played.coins);
    expect(claimRewards(afterOne, { achievementId: 'first-run' })).toBeNull();
    const afterAll = { ...afterOne, ...claimRewards(afterOne) };
    expect(claimRewards(afterAll)).toBeNull();
  });
});
