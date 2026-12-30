import { GameMode, WorldId } from './types';

/** Key of a record: one per world, one for the relay and one for today's daily challenge. */
export function getRecordKey(mode: GameMode, worldId: WorldId): string {
  return mode === 'world' ? worldId : mode;
}

/** Runs with modifiers have their own ghosts, stored next to the standard ones. */
export function getGhostKey(recordKey: string, modified: boolean): string {
  return modified ? `mod:${recordKey}` : recordKey;
}

/** Forgets the daily entries (standard and with modifiers) of a scores or ghosts map. */
export function withoutDaily<T>(entries: Partial<Record<string, T>>): Partial<Record<string, T>> {
  const next = { ...entries };
  delete next[getGhostKey('daily', false)];
  delete next[getGhostKey('daily', true)];
  return next;
}
