import { soundSynth } from '../audio';
import { Obstacle, TutorialPrompt } from '../types';
import { checkAnyCollision, getDinoHitboxes, getObstacleHitbox } from './collisions';
import { LOOKAHEAD } from './constants';
import {
  updateAmbientParticles,
  updateCallouts,
  updateParticles,
  updateSceneryProps,
} from './particles';
import { updatePlayer } from './player';
import { EngineState } from './state';

type Lesson = 'jump' | 'duck';

export interface TutorialState {
  lesson: Lesson;
  obstacle: Obstacle | null;
  /** The world stands still until the player does what is asked */
  waiting: boolean;
  /** The player did it for the current obstacle */
  acted: boolean;
  hit: boolean;
}

/** How far the obstacle is when the world stops: a tap at this moment is always enough. */
const STOP_DISTANCE: Record<Lesson, number> = { jump: 95, duck: 112 };
const GO_DURATION = 2.2;

export function setTutorialPrompt(s: EngineState, prompt: TutorialPrompt) {
  if (s.tutorialPrompt === prompt) return;
  s.tutorialPrompt = prompt;
  s.callbacks.onTutorialChange(prompt);
}

/** A short prologue before the run: nothing in it counts, and a mistake only repeats the lesson. */
export function startTutorial(s: EngineState) {
  s.tutorial = { lesson: 'jump', obstacle: null, waiting: false, acted: false, hit: false };
}

function createLessonObstacle(s: EngineState, lesson: Lesson): Obstacle {
  const flying = lesson === 'duck';
  const y = flying ? 30 : 0;
  return {
    id: s.obstacleIdCounter++,
    kind: flying ? 'air-flyer' : 'ground-small',
    variant: 0,
    x: s.dino.x + LOOKAHEAD + 40,
    y,
    baseY: y,
    waveAmp: 0,
    wavePhase: 0,
    speedMult: 1,
    width: flying ? 46 : 26,
    height: flying ? 30 : 36,
    flapTimer: 0,
    flapFrame: 0,
    // Never counted as an obstacle of the run
    passed: true,
    minClearance: 999,
  };
}

/** Leaves the prologue: the run starts now, from zero. */
export function endTutorial(s: EngineState) {
  if (!s.tutorial) return;
  s.tutorial = null;
  // The scenery carries on from where it is
  s.scrollOffset += s.scrollDist;
  s.scrollDist = 0;
  s.runTimeSec = 0;
  setTutorialPrompt(s, 'go');
  s.callbacks.onTutorialEnd();
}

/** Hides the last message once the run is under way. */
export function updateTutorialPrompt(s: EngineState) {
  if (s.tutorialPrompt === 'go' && s.runTimeSec > GO_DURATION) setTutorialPrompt(s, 'none');
}

export function updateTutorial(s: EngineState, t: TutorialState, dt: number) {
  if (t.waiting) {
    const done = t.lesson === 'jump' ? s.dino.jumpBufferTimer > 0 : s.heldDuck;
    if (!done) return;
    t.waiting = false;
    t.acted = true;
  }

  const speed = s.world.baseSpeed;
  s.scrollSpeed = speed;
  s.scrollDist += speed * dt;
  updatePlayer(s, dt, speed);
  updateSceneryProps(s, dt, speed);
  updateAmbientParticles(s, dt, speed);
  updateParticles(s, dt);
  updateCallouts(s, dt);
  for (const obs of s.obstacles) {
    obs.x -= speed * dt;
    obs.flapFrame = obs.kind === 'air-flyer' ? Math.floor(s.timeSec / 0.14) % 2 : 0;
  }

  const obs = t.obstacle;
  if (!obs) {
    t.obstacle = createLessonObstacle(s, t.lesson);
    t.acted = false;
    t.hit = false;
    s.obstacles = [...s.obstacles.filter((o) => o.x + o.width > 0), t.obstacle];
    return;
  }

  if (!t.hit && checkAnyCollision(getDinoHitboxes(s), getObstacleHitbox(s, obs))) {
    t.hit = true;
    s.shakeTimer = 0.16;
    s.shakeIntensity = 4;
    soundSynth.playLand();
  }

  const distance = obs.x - s.dino.x;
  if (!t.acted && !t.hit && distance > 0 && distance <= STOP_DISTANCE[t.lesson]) {
    if (s.dino.isGrounded) {
      t.waiting = true;
      setTutorialPrompt(s, t.lesson);
    }
  } else if (obs.x + obs.width < s.dino.x - 30) {
    const learned = t.acted && !t.hit;
    t.obstacle = null;
    if (!learned) return;
    if (t.lesson === 'duck') {
      endTutorial(s);
    } else {
      t.lesson = 'duck';
      setTutorialPrompt(s, 'none');
    }
  }
}
