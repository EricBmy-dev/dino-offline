import { beforeEach, describe, expect, it } from 'vitest';
import { getTodayDateKey } from './quests';
import {
  createDefaultProgress,
  exportProgressJson,
  hasLocalStorageCoreSave,
  hydrateProgress,
  loadProgressBackupFromIndexedDB,
  loadProgressSync,
  parseImportedProgressJson,
  PROGRESS_STORAGE_KEY,
  saveProgress,
} from './storage';

const ghost = [
  { d: 0, y: 0 },
  { d: 42, y: 10, duck: true },
];

describe('save files', () => {
  beforeEach(() => localStorage.clear());

  it('gives back what was saved, from localStorage and from the backup', async () => {
    const progress = {
      ...createDefaultProgress(),
      coins: 321,
      modifiedScores: { 'classic-desert': 80 },
      ghostRuns: { 'classic-desert': ghost },
    };
    saveProgress(progress);
    expect(loadProgressSync()).toEqual(progress);
    await expect
      .poll(async () => (await loadProgressBackupFromIndexedDB())?.coins)
      .toBe(321);
  });

  it.each(['{broken', 'null', '[]', '12'])('does not trust an unreadable save: %s', (raw) => {
    localStorage.setItem(PROGRESS_STORAGE_KEY, raw);
    expect(hasLocalStorageCoreSave()).toBe(false);
    expect(loadProgressSync()).toEqual(createDefaultProgress());
  });

  it('repairs invalid values', () => {
    const progress = hydrateProgress({
      coins: -5,
      magnetLevel: 99,
      shieldCharges: 99,
      selectedSkin: 'unknown',
      selectedHat: 'top-hat',
      highScores: { 'classic-desert': 'x' },
      modifiedScores: { relay: -1, 'classic-desert': 12 },
    } as never);
    expect(progress).toMatchObject({
      coins: 0,
      magnetLevel: 3,
      shieldCharges: 3,
      selectedSkin: 'biome-classic',
      selectedHat: 'none',
      modifiedScores: { 'classic-desert': 12 },
    });
    expect(progress.highScores['classic-desert']).toBe(0);
  });

  it('forgets daily records from another day, and only those', () => {
    const saved = {
      ...createDefaultProgress(),
      dailyChallenge: { dateKey: '2020-01-01', highScore: 500, runs: 4 },
      modifiedScores: { daily: 600, relay: 70 },
      ghostRuns: { daily: ghost, 'mod:daily': ghost, relay: ghost },
    };
    const progress = hydrateProgress(saved);
    expect(progress.dailyChallenge).toEqual({ dateKey: getTodayDateKey(), highScore: 0, runs: 0 });
    expect(progress.modifiedScores).toEqual({ relay: 70 });
    expect(Object.keys(progress.ghostRuns)).toEqual(['relay']);
  });

  it('imports an exported file and rejects anything else', () => {
    const progress = { ...createDefaultProgress(), coins: 12, playerName: 'Rex' };
    expect(parseImportedProgressJson(exportProgressJson(progress))).toEqual(progress);
    expect(parseImportedProgressJson('{"hello":1}')).toBeNull();
    expect(parseImportedProgressJson('not json')).toBeNull();
  });
});
