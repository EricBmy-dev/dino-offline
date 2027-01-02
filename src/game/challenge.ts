import { RUN_MODIFIERS } from './modifiers';
import { RunModifierId, RunStats, WorldId } from './types';
import { WORLD_MAP } from './worlds';

/** A course and the score to beat on it. Everything fits in the link: there is no server. */
export interface Challenge {
  worldId: WorldId;
  seed: number;
  score: number;
  /** Name of the sender, may be empty */
  name: string;
  /** Both players get the same help and the same rules */
  shield: boolean;
  headStart: boolean;
  modifiers: RunModifierId[];
}

export interface Boosts {
  shield: boolean;
  headStart: boolean;
}

// To increase whenever the same seed no longer gives the same course
const COURSE_VERSION = '1';
const LINK_KEY = 'defi=';
const MAX_SCORE = 99999;
const NAME_LENGTH = 24;

// The position of each option in the link: only add to the end
const OPTIONS = ['shield', 'headStart', ...RUN_MODIFIERS.map(({ id }) => id)];

/** The challenge a run allows to send, or null when its course cannot be replayed. */
export function createChallenge(stats: RunStats, boosts: Boosts, name: string): Challenge | null {
  if (stats.courseSeed === null || stats.score < 1) return null;
  return {
    ...boosts,
    worldId: stats.worldsVisited[0],
    seed: stats.courseSeed,
    score: Math.min(stats.score, MAX_SCORE),
    name: name.trim(),
    modifiers: stats.modifiers,
  };
}

/** What follows the address of the game, such as `#defi=1_primal-jungle_x3k2_432_0_Nina`. */
export function toChallengeHash(challenge: Challenge): string {
  const { worldId, seed, score, name, shield, headStart, modifiers } = challenge;
  const chosen = [shield && 'shield', headStart && 'headStart', ...modifiers];
  const options = OPTIONS.reduce((sum, id, i) => sum + (chosen.includes(id) ? 2 ** i : 0), 0);
  const parts = [COURSE_VERSION, worldId, seed.toString(36), score, options];
  // Messaging apps cut a link at some punctuation marks
  const safeName = encodeURIComponent(name).replace(
    /[.!'()*~]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `#${LINK_KEY}${parts.join('_')}${safeName && `_${safeName}`}`;
}

/** Reads a link. Anyone may have written it: null unless everything in it is valid. */
export function parseChallengeHash(hash: string): Challenge | null {
  if (!isChallengeHash(hash)) return null;
  const [version, worldId, rawSeed, rawScore, rawOptions, ...rawName] = hash
    .slice(1 + LINK_KEY.length)
    .split('_');
  if (version !== COURSE_VERSION || !Object.hasOwn(WORLD_MAP, worldId ?? '')) return null;
  if (!/^[0-9a-z]{1,7}$/.test(rawSeed ?? '') || !/^\d{1,5}$/.test(rawScore ?? '')) return null;
  if (!/^\d{1,3}$/.test(rawOptions ?? '')) return null;
  const seed = parseInt(rawSeed, 36);
  const score = Number(rawScore);
  const options = Number(rawOptions);
  if (seed > 0xffffffff || score < 1 || options >= 2 ** OPTIONS.length) return null;

  let name = '';
  try {
    name = decodeURIComponent(rawName.join('_'));
  } catch {
    // Cut in the middle of a letter: the course is still good
  }
  const has = (id: string) => (options & (2 ** OPTIONS.indexOf(id))) !== 0;
  return {
    worldId: worldId as WorldId,
    seed,
    score,
    name: name.replace(/\p{C}/gu, '').trim().slice(0, NAME_LENGTH),
    shield: has('shield'),
    headStart: has('headStart'),
    modifiers: RUN_MODIFIERS.map(({ id }) => id).filter(has),
  };
}

export function isChallengeHash(hash: string): boolean {
  return hash.startsWith(`#${LINK_KEY}`);
}
