import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeContext } from '../../test/fakeCanvas';
import { GameMode, PowerUpKind, RunModifierId, RunStats } from '../types';
import { WORLD_MAP, WORLDS } from '../worlds';
import { DinoEngine } from './DinoEngine';
import { LOOKAHEAD } from './constants';
import { POWER_UP_COLORS } from './powerUps';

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
    onPowerUpChange: () => {},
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

  /** Obstacles and power-ups of a seeded run, with the distance where they appear. */
  function recordSeededRun(
    prepare: (engine: DinoEngine) => void,
    eachFrame: (state: DinoEngine['state']) => void = () => {}
  ) {
    const { engine, state } = createEngine('world');
    prepare(engine);
    const course = new Map<string, string>();
    play(75, 60, () => {
      state.invulnerableTimer = 1;
      eachFrame(state);
      if (state.tutorial) return;
      for (const o of state.obstacles) {
        const position = Math.round(state.scrollDist + o.x - state.dino.x);
        // The last obstacle of the tutorial is still there when the run starts
        if (!course.has(`${o.id}`) && position > LOOKAHEAD) {
          course.set(`${o.id}`, `${o.kind} ${o.y} at ${position}`);
        }
      }
      for (const item of state.powerUps) {
        if (item.x < state.dino.x + LOOKAHEAD) continue;
        const position = Math.round((state.scrollDist + item.x - state.dino.x) / 20);
        course.set(`power-up ${position}`, item.kind);
      }
    });
    engine.stopLoop();
    return [...course.values()];
  }
  const reef = { world: WORLD_MAP['sunken-reef'], seed: 987654 };

  it('gives the same course again from its seed, whatever the player does', () => {
    const first = recordSeededRun((engine) => engine.startNewRun(false, false, [], false, reef));
    const other = recordSeededRun(
      (engine) => engine.startNewRun(false, false, [], false, reef),
      (state) => {
        // Bonus points, slow motion and coins change nothing on the track
        state.distanceScore += 0.2;
        if (state.runTimeSec > 10 && state.runTimeSec < 30) {
          state.activePowerUp = 'slow-motion';
          state.powerUpTimer = 3;
        }
      }
    );
    expect(first.length).toBeGreaterThan(50);
    expect(first.some((item) => item in POWER_UP_COLORS)).toBe(true);
    // Time goes by more slowly: the second run does not go as far
    expect(other.length).toBeGreaterThan(40);
    expect(first.slice(0, other.length - 2)).toEqual(other.slice(0, -2));

    const different = recordSeededRun((engine) =>
      engine.startNewRun(false, false, [], false, { ...reef, seed: 5 })
    );
    expect(different.slice(0, 20)).not.toEqual(first.slice(0, 20));
  });

  it('sends the friend on the course of the original run', () => {
    let seed = 0;
    const original = recordSeededRun((engine) => {
      engine.setWorld(reef.world, 0);
      engine.startNewRun(true, true, ['chaos-waves']);
      seed = engine.state.runSeed;
    });
    const friend = recordSeededRun((engine) =>
      engine.startNewRun(true, true, ['chaos-waves'], false, { ...reef, seed })
    );
    expect(friend).toEqual(original);
  });

  it('keeps the course after the tutorial', () => {
    const direct = recordSeededRun((engine) => engine.startNewRun(false, false, [], false, reef));
    const taught = recordSeededRun(
      (engine) => engine.startNewRun(false, false, [], true, reef),
      (state) => {
        if (state.tutorialPrompt === 'jump' && state.tutorial?.waiting) {
          state.dino.jumpBufferTimer = 0.1;
        }
        state.heldDuck = state.tutorialPrompt === 'duck';
      }
    );
    expect(taught.length).toBeGreaterThan(40);
    expect(taught.slice(0, 40)).toEqual(direct.slice(0, 40));
  });

  function startWithPowerUp(kind: PowerUpKind, modifiers: RunModifierId[] = []) {
    const result = createEngine('world');
    result.engine.startNewRun(false, false, modifiers);
    play(0.5, 60);
    const { state } = result;
    state.powerUps.push({ kind, x: state.dino.x + 60, y: 30 });
    play(0.3, 60);
    expect(state.powerUps).toEqual([]);
    expect(state.powerUpsCollected).toBe(1);
    return result;
  }

  it('protects with the shield found on the track', () => {
    const { state, onGameOver } = startWithPowerUp('shield');
    expect(state.shieldActive).toBe(true);
    state.powerUps.push({ kind: 'shield', x: state.dino.x + 20, y: 30 });
    play(0.1, 60);
    expect(state.runCoins).toBe(5);
    play(20, 60);
    expect(onGameOver).toHaveBeenCalledTimes(1);
  });

  it('counts coins twice, but only once for the goals', () => {
    const { state } = startWithPowerUp('double-coins');
    const coin = { id: 1, x: state.dino.x + 10, y: 20, radius: 9, collected: false, bobOffset: 0 };
    state.coins = [coin];
    play(0.1, 60);
    expect(state).toMatchObject({ runCoins: 2, trackCoins: 1 });
    state.invulnerableTimer = 20;
    play(10, 60);
    expect(state.activePowerUp).toBeNull();
  });

  it('slows time down, then gives back the normal speed', () => {
    const { state } = startWithPowerUp('slow-motion');
    state.invulnerableTimer = 20;
    const measure = () => {
      const before = state.runTimeSec;
      play(1, 60);
      return state.runTimeSec - before;
    };
    expect(measure()).toBeCloseTo(0.65, 1);
    play(10, 60);
    expect(measure()).toBeCloseTo(1, 1);
  });

  it('hangs power-ups where a jump can reach them, without a shield in hardcore', () => {
    const kinds = new Set<string>();
    for (const world of WORLDS) {
      const { engine, state } = createEngine('world');
      engine.startNewRun(false, false, ['hardcore-zero-error'], false, { world });
      const highestJump = (710 * world.jumpScale) ** 2 / (2 * 2150 * world.gravityScale);
      play(70, 60, () => {
        state.invulnerableTimer = 1;
        for (const { kind, y } of state.powerUps) {
          kinds.add(kind);
          expect(y).toBeLessThan(highestJump + 48);
        }
      });
      engine.stopLoop();
    }
    expect([...kinds].sort()).toEqual(['double-coins', 'slow-motion']);
  });

  it('keeps the chosen speed in training, with the obstacles of that speed', () => {
    const { engine, state } = createEngine('relay');
    const world = WORLD_MAP['arctic-glacier'];
    engine.startNewRun(false, false, [], false, { world, steadySpeed: 1.6, startProgress: 250 });
    expect(state.world.id).toBe('arctic-glacier');
    play(12, 60, () => {
      state.invulnerableTimer = 1;
    });
    expect(state.speed).toBe(world.baseSpeed * 1.6);
    expect(state.difficultyTier).toBeGreaterThanOrEqual(3);

    // Back to the menu, then a run in the selected mode
    engine.setGameMode('relay', 0, []);
    engine.setGameState('TITLE_MENU');
    engine.startNewRun();
    play(5, 60);
    expect(state.steadySpeed).toBe(0);
    expect(state.speed).toBeGreaterThan(state.world.baseSpeed);
  });

  it('draws without shaking, flash or weather when effects are reduced', () => {
    const { engine, state } = createEngine('world');
    engine.startNewRun();
    play(1, 60);
    const fills: unknown[] = [];
    state.ctx = createFakeContext((name, args) => name === 'fillStyle' && fills.push(args[0]));
    const flash = () => {
      fills.length = 0;
      state.flashAlpha = 0.5;
      play(0.02, 60);
      return fills.some((fill) => String(fill).startsWith('rgba(255, 255, 255, 0.4'));
    };
    expect(flash()).toBe(true);
    engine.setAccessibility(true, true);
    expect(flash()).toBe(false);
  });
});
