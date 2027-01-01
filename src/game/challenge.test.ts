import { describe, expect, it } from 'vitest';
import { makeRunStats } from '../test/runStats';
import { Challenge, createChallenge, parseChallengeHash, toChallengeHash } from './challenge';

const challenge: Challenge = {
  worldId: 'primal-jungle',
  seed: 4294967295,
  score: 432,
  name: 'Zoé_(le 1er).',
  shield: false,
  headStart: true,
  modifiers: ['turbo-15', 'chaos-waves'],
};

describe('challenge links', () => {
  it('gives back exactly what was sent', () => {
    const hash = toChallengeHash(challenge);
    expect(parseChallengeHash(hash)).toEqual(challenge);
    expect(parseChallengeHash(toChallengeHash({ ...challenge, name: '' }))?.name).toBe('');
    // Nothing a messaging app would leave out of the link
    expect(hash).toMatch(/^#defi=[\w%=-]+$/);
  });

  it('refuses links that are wrong or cut', () => {
    for (const hash of [
      '',
      '#autre',
      '#defi=',
      '#defi=2_primal-jungle_a_432_0',
      '#defi=1_nowhere_a_432_0',
      '#defi=1_toString_a_432_0',
      '#defi=1_primal-jungle_a_0_0',
      '#defi=1_primal-jungle_a_-5_0',
      '#defi=1_primal-jungle_zzzzzzz_432_0',
      '#defi=1_primal-jungle_a_432',
      '#defi=1_primal-jungle_a_432_64',
    ]) {
      expect(parseChallengeHash(hash)).toBeNull();
    }
  });

  it('keeps the course when the name is damaged, and cleans the name', () => {
    expect(parseChallengeHash('#defi=1_primal-jungle_a_432_0_Zo%C3')?.name).toBe('');
    const long = parseChallengeHash(`#defi=1_primal-jungle_a_432_0_%E2%80%AE%0A${'x'.repeat(90)}`);
    expect(long?.name).toBe('x'.repeat(24));
  });

  it('needs a course that can be replayed, and a score', () => {
    const boosts = { shield: false, headStart: false };
    expect(createChallenge(makeRunStats({ score: 9 }), boosts, '')).toMatchObject({ score: 9 });
    expect(createChallenge(makeRunStats({ score: 0 }), boosts, '')).toBeNull();
    expect(createChallenge(makeRunStats({ score: 9, courseSeed: null }), boosts, '')).toBeNull();
  });
});
