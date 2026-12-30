import { afterEach, describe, expect, it, vi } from 'vitest';
import { soundSynth } from './audio';
import { music, SONGS, STEPS_PER_BAR } from './music';
import { WORLDS } from './worlds';

/** An audio context that only counts its oscillators. */
function createFakeAudio() {
  const param = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() };
  const context = {
    currentTime: 0,
    destination: {},
    notes: 0,
    createGain: () => ({ gain: param, connect: () => {}, disconnect: () => {}, context }),
    createOscillator: () => {
      context.notes += 1;
      return { frequency: param, connect: () => {}, start: () => {}, stop: () => {} };
    },
  };
  return context;
}

afterEach(() => {
  music.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('music', () => {
  it('has a well formed song for each world', () => {
    for (const { id } of WORLDS) {
      const song = SONGS[id];
      expect(song.lead).toMatch(/^[\d.]{32}$/);
      for (const pattern of [song.bass, song.kick, song.hat]) {
        expect(pattern).toHaveLength(STEPS_PER_BAR);
      }
      expect(song.bass).toMatch(/^[\d.]+$/);
      expect(song.kick + song.hat).toMatch(/^[x.]+$/);
    }
  });

  it('plays until stopped, without piling up two loops', () => {
    vi.useFakeTimers();
    const audio = createFakeAudio();
    vi.spyOn(soundSynth, 'getContext').mockReturnValue(audio as unknown as AudioContext);
    const wait = (seconds: number) => {
      for (let i = 0; i < seconds * 10; i++) {
        audio.currentTime += 0.1;
        vi.advanceTimersByTime(100);
      }
    };

    music.play('classic-desert');
    wait(4);
    const once = audio.notes;
    expect(once).toBeGreaterThan(20);

    music.play('classic-desert');
    wait(4);
    expect(audio.notes).toBeLessThan(once * 2.3);

    music.stop();
    const atStop = audio.notes;
    wait(2);
    expect(audio.notes).toBe(atStop);
  });

  it('stays silent when the sound is off', () => {
    soundSynth.setMuted(true);
    expect(() => music.play('lunar-orbit')).not.toThrow();
    soundSynth.setMuted(false);
  });
});
