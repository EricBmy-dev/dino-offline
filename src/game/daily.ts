import { getDateKey, getTodayDateKey } from './quests';
import { DailyHistoryEntry, DailyStreak, SavedProgress, WorldId } from './types';

export const HISTORY_DAYS = 30;

/** Coins for the first daily challenge of the day, by day of the streak. The last one repeats. */
const STREAK_REWARDS = [5, 10, 15, 20, 25, 30, 40];

export function getStreakReward(day: number): number {
  return STREAK_REWARDS[Math.min(Math.max(day, 1), STREAK_REWARDS.length) - 1];
}

/** The date `days` later (or earlier, when negative). */
export function shiftDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return getDateKey(new Date(year, month - 1, day + days));
}

/** The streak still alive today: it is lost once a whole day went by without a challenge. */
export function getCurrentStreak(streak: DailyStreak, today = getTodayDateKey()): number {
  return streak.lastDateKey >= shiftDateKey(today, -1) ? streak.count : 0;
}

/** What today's first challenge brings, or null if it was already played. */
export function getNextStreak(
  streak: DailyStreak,
  today = getTodayDateKey()
): { day: number; reward: number } | null {
  // A last date in the future means the clock went back: wait for it instead of paying twice
  if (streak.lastDateKey >= today) return null;
  const day = getCurrentStreak(streak, today) + 1;
  return { day, reward: getStreakReward(day) };
}

/** Writes today's challenge in the history, most recent day first. */
export function recordDaily(
  history: DailyHistoryEntry[],
  dateKey: string,
  worldId: WorldId,
  score: number
): DailyHistoryEntry[] {
  return [{ dateKey, worldId, score }, ...history.filter((entry) => entry.dateKey !== dateKey)]
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, HISTORY_DAYS);
}

/** The last seven days, oldest first, with a gap where no challenge was played. */
export function getLastWeek(
  progress: Pick<SavedProgress, 'dailyHistory'>,
  today = getTodayDateKey()
): { dateKey: string; entry: DailyHistoryEntry | null }[] {
  return [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
    const dateKey = shiftDateKey(today, offset);
    return {
      dateKey,
      entry: progress.dailyHistory.find((entry) => entry.dateKey === dateKey) ?? null,
    };
  });
}
