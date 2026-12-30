import { soundSynth, toGain } from './audio';
import { WorldId } from './types';

/**
 * A short loop for each world, played note by note: no audio file to download, so it works offline.
 *
 * Patterns are read one character per sixteenth note: a digit is a step of the scale above the
 * chord of the bar, a dot is a rest. The melody lasts two bars, the chords four.
 */
interface Song {
  bpm: number;
  /** MIDI number of the lowest note of the bass */
  root: number;
  scale: number[];
  chords: [number, number, number, number];
  lead: string;
  bass: string;
  kick: string;
  hat: string;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const HIRAJOSHI = [0, 2, 3, 7, 8];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];

export const STEPS_PER_BAR = 16;

export const SONGS: Record<WorldId, Song> = {
  'classic-desert': {
    bpm: 126,
    root: 36,
    scale: MAJOR,
    chords: [0, 5, 3, 4],
    lead: '0.2.4.2.7...4...4.2.0.2.4.......',
    bass: '0..0..0.4..4..2.',
    kick: 'x.......x.......',
    hat: '....x.......x...',
    leadWave: 'square',
    bassWave: 'triangle',
  },
  'volcanic-cinder': {
    bpm: 134,
    root: 33,
    scale: PHRYGIAN,
    chords: [0, 0, 1, 0],
    lead: '0...0.1.2...1...0...4...2.1.0...',
    bass: '0.00..0.0.00..1.',
    kick: 'x...x...x...x...',
    hat: '..x...x...x...x.',
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
  },
  'arctic-glacier': {
    bpm: 112,
    root: 38,
    scale: LYDIAN,
    chords: [0, 1, 4, 0],
    lead: '4.7.9.7.4.......2.4.7.4.3.......',
    bass: '0.......4.......',
    kick: 'x.........x.....',
    hat: '....x.......x...',
    leadWave: 'sine',
    bassWave: 'triangle',
  },
  'kyoto-dusk': {
    bpm: 108,
    root: 38,
    scale: HIRAJOSHI,
    chords: [0, 0, 3, 1],
    lead: '5...4.3.2...3...4...2.1.0.......',
    bass: '0.....2.0.......',
    kick: 'x.......x.x.....',
    hat: '............x...',
    leadWave: 'triangle',
    bassWave: 'triangle',
  },
  'lunar-orbit': {
    bpm: 100,
    root: 33,
    scale: MINOR,
    chords: [0, 5, 2, 6],
    lead: '0.4.7.9.7.4.2.4.0.4.7.8.7.4.2.0.',
    bass: '0...........0...',
    kick: 'x...............',
    hat: '........x.......',
    leadWave: 'sine',
    bassWave: 'sine',
  },
  'primal-jungle': {
    bpm: 120,
    root: 35,
    scale: DORIAN,
    chords: [0, 3, 0, 6],
    lead: '0..2..4...6.4...4..2..3...2.0...',
    bass: '0..0..4.0..0..2.',
    kick: 'x..x..x.x..x....',
    hat: '..x.x..x..x.x.x.',
    leadWave: 'triangle',
    bassWave: 'triangle',
  },
  'sunken-reef': {
    bpm: 96,
    root: 36,
    scale: LYDIAN,
    chords: [0, 4, 1, 0],
    lead: '0.2.4.6.9...7...6.4.2.4.6.......',
    bass: '0.....4...7.....',
    kick: 'x.......x.......',
    hat: '......x.......x.',
    leadWave: 'sine',
    bassWave: 'triangle',
  },
};

const LOOKAHEAD_SEC = 0.25;
const TICK_MS = 60;
/** Quiet enough to leave room for the jump and coin sounds */
const VOLUME = 0.55;
const RUSH_TEMPO = 1.14;

function noteFrequency(song: Song, degree: number, octave: number): number {
  const octaves = Math.floor(degree / song.scale.length) + octave;
  const midi = song.root + song.scale[degree % song.scale.length] + octaves * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

function playNote(
  ctx: BaseAudioContext,
  out: AudioNode,
  wave: OscillatorType,
  frequency: number,
  time: number,
  duration: number,
  volume: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(frequency, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function playKick(ctx: BaseAudioContext, out: AudioNode, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(130, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
  gain.gain.setValueAtTime(0.13, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
  osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(time + 0.15);
}

/** Loudness of a wave compared to the others, for the same level */
const WAVE_LEVEL: Partial<Record<OscillatorType, number>> = {
  square: 0.4,
  sawtooth: 0.45,
  triangle: 1,
  sine: 1.1,
};

/** Plays one sixteenth note of the song. `rush` is the frenzy and boss version. */
export function playStep(
  ctx: BaseAudioContext,
  out: AudioNode,
  song: Song,
  step: number,
  time: number,
  rush: boolean
) {
  const inBar = step % STEPS_PER_BAR;
  const chord = song.chords[Math.floor(step / STEPS_PER_BAR) % song.chords.length];
  const stepSec = 60 / song.bpm / 4;

  const lead = song.lead[step % song.lead.length];
  if (lead !== '.') {
    const level = 0.06 * (WAVE_LEVEL[song.leadWave] ?? 1);
    const frequency = noteFrequency(song, Number(lead) + chord, 3);
    playNote(ctx, out, song.leadWave, frequency, time, stepSec * 2.6, level);
  }
  const bass = song.bass[inBar];
  if (bass !== '.') {
    const level = 0.12 * (WAVE_LEVEL[song.bassWave] ?? 1);
    const frequency = noteFrequency(song, Number(bass) + chord, 1);
    playNote(ctx, out, song.bassWave, frequency, time, stepSec * 2, level);
  }
  if (song.kick[inBar] === 'x' || (rush && inBar % 4 === 0)) playKick(ctx, out, time);
  if (song.hat[inBar] === 'x' || (rush && inBar % 2 === 0)) {
    playNote(ctx, out, 'square', 7200, time, 0.035, 0.012);
  }
}

class MusicPlayer {
  private song: Song | null = null;
  private out: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private rush = false;
  private volume = 1;

  /** Starts the loop of a world, or moves on to it. Does nothing while the sound is off. */
  public play(worldId: WorldId) {
    const song = SONGS[worldId];
    if (this.timer !== null && this.song === song) return;
    this.stop();
    const ctx = soundSynth.getContext();
    if (!ctx) return;
    this.song = song;
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(VOLUME * toGain(this.volume), ctx.currentTime);
    this.out.connect(ctx.destination);
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.08;
    const tick = () => this.schedule(ctx);
    tick();
    this.timer = setInterval(tick, TICK_MS);
  }

  public stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.song = null;
    const out = this.out;
    this.out = null;
    if (!out) return;
    // Notes already scheduled fade out with their output
    const now = out.context.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(0, now, 0.04);
    setTimeout(() => out.disconnect(), 400);
  }

  /** From 0 to 1. Can change while playing. */
  public setVolume(volume: number) {
    this.volume = volume;
    this.out?.gain.setTargetAtTime(VOLUME * toGain(volume), this.out.context.currentTime, 0.03);
  }

  public setRush(rush: boolean) {
    this.rush = rush;
  }

  private schedule(ctx: AudioContext) {
    if (!this.song || !this.out) return;
    // After a freeze of the page, carry on from now instead of catching up
    if (this.nextTime < ctx.currentTime - LOOKAHEAD_SEC) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_SEC) {
      playStep(ctx, this.out, this.song, this.step, this.nextTime, this.rush);
      this.nextTime += 60 / this.song.bpm / 4 / (this.rush ? RUSH_TEMPO : 1);
      this.step += 1;
    }
  }
}

export const music = new MusicPlayer();
