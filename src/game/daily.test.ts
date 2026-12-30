import { describe, expect, it } from 'vitest';
import {
  getCurrentStreak,
  getLastWeek,
  getNextStreak,
  HISTORY_DAYS,
  recordDaily,
  shiftDateKey,
} from './daily';
import { DailyHistoryEntry } from './types';

const streak = (count: number, lastDateKey: string) => ({ count, best: count, lastDateKey });

describe('daily streak', () => {
  it('moves across months, years and clock changes', () => {
    expect(shiftDateKey('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDateKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDateKey('2027-03-28', -1)).toBe('2027-03-27');
    expect(shiftDateKey('2027-10-31', 1)).toBe('2027-11-01');
  });

  it('grows day after day, then stops growing its reward', () => {
    expect(getNextStreak(streak(0, ''), '2027-01-05')).toEqual({ day: 1, reward: 5 });
    expect(getNextStreak(streak(3, '2027-01-04'), '2027-01-05')).toEqual({ day: 4, reward: 20 });
    expect(getNextStreak(streak(50, '2027-01-04'), '2027-01-05')).toEqual({ day: 51, reward: 40 });
  });

  it('pays once a day, even when the clock goes back', () => {
    expect(getNextStreak(streak(3, '2027-01-05'), '2027-01-05')).toBeNull();
    expect(getNextStreak(streak(3, '2027-01-05'), '2027-01-04')).toBeNull();
  });

  it('is lost after a day without playing', () => {
    expect(getCurrentStreak(streak(3, '2027-01-04'), '2027-01-05')).toBe(3);
    expect(getCurrentStreak(streak(3, '2027-01-03'), '2027-01-05')).toBe(0);
    expect(getNextStreak(streak(3, '2027-01-03'), '2027-01-05')?.day).toBe(1);
  });
});

describe('daily history', () => {
  it('keeps one entry per day, and only the most recent ones', () => {
    let history: DailyHistoryEntry[] = [];
    for (let i = 0; i < HISTORY_DAYS + 5; i++) {
      const day = shiftDateKey('2027-01-01', i);
      history = recordDaily(history, day, 'lunar-orbit', 10);
      history = recordDaily(history, day, 'lunar-orbit', 100 + i);
    }
    expect(history).toHaveLength(HISTORY_DAYS);
    expect(history[0]).toMatchObject({ dateKey: '2027-02-04', score: 134 });
  });

  it('shows the last seven days with the missing ones', () => {
    const dailyHistory = recordDaily([], '2027-01-03', 'lunar-orbit', 80);
    const week = getLastWeek({ dailyHistory }, '2027-01-05');
    expect(week.map(({ dateKey }) => dateKey).at(0)).toBe('2026-12-30');
    expect(week.map(({ entry }) => entry?.score ?? null)).toEqual([null, null, null, null, 80, null, null]);
  });
});
