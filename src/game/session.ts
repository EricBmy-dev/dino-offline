import { Challenge } from './challenge';
import { CourseSettings } from './engine';
import { WorldId } from './types';
import { WORLD_MAP } from './worlds';

/** What is being played outside the modes of the lobby. */
export type Session =
  | { kind: 'practice'; worldId: WorldId; level: number }
  | { kind: 'challenge'; challenge: Challenge };

/** Training speeds, each with the obstacles usually met at that speed. */
export const PRACTICE_LEVELS = [
  { speed: 1, startProgress: 0 },
  { speed: 1.3, startProgress: 100 },
  { speed: 1.6, startProgress: 250 },
  { speed: 2, startProgress: 500 },
];

export function getCourse(session: Session): CourseSettings {
  if (session.kind === 'challenge') {
    const { worldId, seed } = session.challenge;
    return { world: WORLD_MAP[worldId], seed };
  }
  const { speed, startProgress } = PRACTICE_LEVELS[session.level];
  return { world: WORLD_MAP[session.worldId], steadySpeed: speed, startProgress };
}
