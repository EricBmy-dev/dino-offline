import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeContext } from '../../test/fakeCanvas';
import { GameMode, RunModifierId, RunStats } from '../types';
import { WORLD_MAP, WORLDS } from '../worlds';
import { DinoEngine } from './DinoEngine';
import { LOOKAHEAD } from './constants';

let now = 0;
let nextFrame: FrameRequestCallback = () => {};

function createEngine(mode: GameMode, screenWidth = 1200) {
  const canvas = document.createElement('canvas');
  canvas.getContext = (() => createFakeContext()) as unknown as typeof canvas.getContext;
  const container = document.createElement('div');
  container.append(canvas);
  container.getBoundingClientRect = () => ({ width: screenWidth, height: 720 }) as DOMRect;
  const onGameOver = vi.fn<(stats: RunStats) => void>();
  const onTutorialEnd = vi.fn();
  const callbacks = {
    onScoreChange: () => {},
    onRunCoinsChange: () => {},
    onDifficultyChange: () => {},
    onShieldChange: () => {},
    onComboChange: () => {},
    onHazardChange: () => {},
    onFrenzyChange: () => {},
    onSpecialEventChange: () => {},
    onTutorialChange: () => {},
    onTutorialEnd,
    onActiveWorldChange: () => {},
    onGameOver,
  };
  const engine = new DinoEngine(
    canvas,
    WORLDS[0],
    mode,
    0,
    'biome-classic',
    'none',
    'none',
    0,
    0,
    [],
    callbacks
  );
  engine.setDailyChallenge(20261229, WORLD_MAP['volcanic-cinder']);
  engine.startLoop();
  return { engine, state: engine.state, onGameOver, onTutorialEnd };
}

/** Runs the loop, calling `eachFrame` before every image. */
function play(seconds: number, fps: number, eachFrame: () => void = () => {}) {
  const end = now + seconds * 1000;
  while (now < end) {
    now += 1000 / fps;
    eachFrame();
    nextFrame(now);
  }
}

/** The course of a run where nothing can hit the dino: what appears, and where. */
function recordCourse(mode: GameMode, fps: number, screenWidth: number) {
  const { engine, state } = createEngine(mode, screenWidth);
  engine.startNewRun();
  const course = new Map<string, string>();
  const reactionDistances: number[] = [];
  play(60, fps, () => {
    state.invulnerableTimer = 1;
    for (const o of state.obstacles) {
      const key = `obstacle ${o.id}`;
      if (course.has(key)) continue;
      const position = Math.round(state.scrollDist + o.x - state.dino.x);
      course.set(key, `${o.kind} ${o.width}x${o.height} at ${position}`);
      reactionDistances.push(o.x - state.dino.x);
    }
  });
  engine.stopLoop();
  return { course: [...course.values()], reactionDistances };
}

beforeEach(() => {
  now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    nextFrame = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
});

describe('DinoEngine', () => {
  it('gives everyone the same daily course, whatever the screen', () => {
    const phone = recordCourse('daily', 60, 390).course;
    const desktop = recordCourse('daily', 144, 1920).course;
    expect(phone.length).toBeGreaterThan(30);
    // The last ones may appear just before or after the cut
    const common = Math.min(phone.length, desktop.length) - 1;
    expect(desktop.slice(0, common)).toEqual(phone.slice(0, common));
  });

  it('shows obstacles from the same distance on every screen', () => {
    for (const width of [320, 390, 1200, 2560]) {
      const { reactionDistances } = recordCourse('world', 60, width);
      expect(Math.min(...reactionDistances)).toBeGreaterThanOrEqual(LOOKAHEAD);
      expect(Math.max(...reactionDistances)).toBeLessThan(LOOKAHEAD + 80);
    }
  });

  it('jumps, ducks and lands', () => {
    const { engine, state } = createEngine('world');
    engine.startNewRun();
    engine.handleJumpDown();
    play(0.2, 60);
    expect(state.dino.y).toBeGreaterThan(40);
    engine.handleJumpUp();
    play(1, 60);
    expect(state.dino.isGrounded).toBe(true);
    engine.handleDuckDown();
    play(0.1, 60);
    expect(state.dino.isDucking).toBe(true);
  });

  it('does not move while paused', () => {
    const { engine, state } = createEngine('world');
    engine.startNewRun();
    play(1, 60);
    engine.setGameState('PAUSED');
    const { scrollDist } = state;
    play(1, 60);
    expect(state.scrollDist).toBe(scrollDist);
  });

  it('ends the run on a collision, after the shield is gone', () => {
    const { engine, state, onGameOver } = createEngine('world');
    engine.startNewRun(true);
    play(20, 60);
    expect(state.shieldActive).toBe(false);
    expect(onGameOver).toHaveBeenCalledTimes(1);
    const stats = onGameOver.mock.calls[0][0];
    expect(stats.score).toBeGreaterThan(0);
    expect(stats.isNewBest).toBe(true);
  });

  it('refuses boosts in hardcore', () => {
    const { engine, state } = createEngine('world');
    const modifiers: RunModifierId[] = ['hardcore-zero-error'];
    engine.startNewRun(true, true, modifiers);
    expect(state.shieldActive).toBe(false);
    expect(state.headStartTimer).toBe(0);
  });

  it('lists the worlds crossed in a relay run', () => {
    const { engine, state, onGameOver } = createEngine('relay');
    engine.startNewRun();
    play(1, 60);
    state.distanceScore = 460;
    play(0.5, 60);
    state.distanceScore = 910;
    play(20, 60);
    expect(onGameOver.mock.calls[0][0].worldsVisited).toEqual(WORLDS.slice(0, 3).map((w) => w.id));
  });

  it('sends the dino to the ceiling and back, with room to land', () => {
    const { engine, state } = createEngine('world');
    engine.startNewRun(false, false, ['inverted-gravity']);
    let onCeiling = false;
    let landings = 0;
    let wasGrounded = true;
    let roomToReact = Infinity;
    const surfaces: boolean[] = [];
    play(60, 60, () => {
      state.invulnerableTimer = 1;
      if (state.onCeiling !== onCeiling) {
        onCeiling = state.onCeiling;
        surfaces.push(onCeiling);
        wasGrounded = false;
      }
      if (!wasGrounded && state.dino.isGrounded) {
        wasGrounded = true;
        landings += 1;
        const ahead = state.obstacles
          .filter((o) => o.x + o.width > state.dino.x)
          .map((o) => (o.x - state.dino.x - state.dino.width) / (state.speed * o.speedMult));
        roomToReact = Math.min(roomToReact, ...ahead);
      }
    });
    expect(surfaces.slice(0, 4)).toEqual([true, false, true, false]);
    expect(landings).toBeGreaterThanOrEqual(4);
    expect(roomToReact).toBeGreaterThan(0.4);
  });

  it('keeps the same daily course with portals when a shield breaks something', () => {
    const portals = (useShield: boolean) => {
      const { engine, state } = createEngine('daily');
      engine.startNewRun(useShield, false, ['inverted-gravity', 'chaos-waves']);
      const found: number[] = [];
      play(50, 60, () => {
        if (!useShield) state.invulnerableTimer = 1;
        else if (!state.shieldActive) {
          // As if the player had a new shield each time: obstacles get destroyed on the way
          state.shieldActive = true;
          state.invulnerableTimer = 0;
        }
        const portal = state.gravityPortal;
        if (portal && !portal.crossed && portal.x - state.dino.x > LOOKAHEAD) {
          found.push(Math.round(state.scrollDist / 100));
        }
      });
      engine.stopLoop();
      return [...new Set(found)];
    };
    const course = portals(false);
    expect(course.length).toBeGreaterThanOrEqual(3);
    expect(portals(true)).toEqual(course);
  });

  it('goes back to the floor in the lobby', () => {
    const { engine, state } = createEngine('world');
    engine.startNewRun(false, false, ['inverted-gravity']);
    play(4, 60, () => {
      state.invulnerableTimer = 1;
    });
    expect(state.onCeiling).toBe(true);
    engine.setGameState('TITLE_MENU');
    expect(state.onCeiling).toBe(false);
    expect(state.gravityPortal).toBeNull();
  });

  it.each(['volcanic-cinder', 'lunar-orbit', 'primal-jungle', 'sunken-reef'] as const)(
    'never puts a hazard right against an obstacle in %s',
    (worldId) => {
      const { engine, state } = createEngine('world');
      engine.setWorld(WORLD_MAP[worldId], 0);
      engine.startNewRun();
      let hazards = 0;
      let smallestGap = Infinity;
      const seen = new Set<number>();
      play(90, 60, () => {
        state.invulnerableTimer = 1;
        for (const h of state.hazards) {
          if (seen.has(h.id) || h.x > state.dino.x + state.dino.width) continue;
          seen.add(h.id);
          hazards += 1;
          for (const o of state.obstacles) {
            const gap = Math.max(o.x - (h.x + h.width), h.x - (o.x + o.width));
            smallestGap = Math.min(smallestGap, gap);
          }
        }
      });
      expect(hazards).toBeGreaterThanOrEqual(3);
      expect(smallestGap).toBeGreaterThan(150);
    }
  );

  it.each(WORLDS.map((world) => world.id))('teaches to jump and duck with single taps in %s', (id) => {
    const { engine, state, onGameOver, onTutorialEnd } = createEngine('world');
    engine.setWorld(WORLD_MAP[id], 0);
    engine.startNewRun(false, false, [], true);
    const stopped: string[] = [];
    play(12, 60, () => {
      if (!state.tutorial?.waiting) {
        engine.handleJumpUp();
        if (!state.tutorial) state.invulnerableTimer = 1;
        return;
      }
      stopped.push(state.tutorialPrompt);
      if (state.tutorialPrompt === 'jump') engine.handleJumpDown();
      else engine.handleDuckDown();
    });
    expect(stopped).toEqual(['jump', 'duck']);
    expect(onTutorialEnd).toHaveBeenCalledTimes(1);
    expect(onGameOver).not.toHaveBeenCalled();
  });

  it('waits for the player, repeats a failed lesson, then starts from zero', () => {
    const { engine, state, onGameOver } = createEngine('world');
    engine.startNewRun(false, false, [], true);
    play(10, 60);
    expect(state.tutorialPrompt).toBe('jump');
    const { scrollDist } = state;
    play(5, 60);
    expect(state.scrollDist).toBe(scrollDist);
    engine.handleJumpDown();
    play(4, 60);
    expect(state.tutorialPrompt).toBe('duck');

    // Released too early: the dino gets hit, and the same lesson comes back
    engine.handleJumpUp();
    engine.handleDuckDown();
    play(0.1, 60);
    engine.handleDuckUp();
    play(5, 60);
    expect(state.tutorial).toMatchObject({ lesson: 'duck', waiting: true });
    expect(onGameOver).not.toHaveBeenCalled();
    expect(state.distanceScore).toBe(0);

    engine.handleDuckDown();
    play(0.7, 60);
    expect(state.tutorial).toBeNull();
    expect(state.runTimeSec).toBeLessThan(0.7);
    expect(state.scrollDist).toBeLessThan(300);
  });
});
