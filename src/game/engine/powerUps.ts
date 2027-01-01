import { soundSynth } from '../audio';
import { Obstacle, PowerUpKind } from '../types';
import { isOnCeiling } from './gravity';
import { spawnCallout, spawnParticle } from './particles';
import { EngineState } from './state';

const KINDS: PowerUpKind[] = ['shield', 'slow-motion', 'double-coins'];
/** In seconds of play. The shield lasts until it is hit. */
const DURATIONS = { 'slow-motion': 6, 'double-coins': 9 };
const SLOW_FACTOR = 0.65;
/** Time to get back to full speed */
const SLOW_RELEASE = 0.7;
const RADIUS = 14;
/** What a shield is worth when there is already one */
const SPARE_SHIELD_COINS = 5;

export const POWER_UP_COLORS: Record<PowerUpKind, string> = {
  shield: '#38BDF8',
  'slow-motion': '#A78BFA',
  'double-coins': '#FACC15',
};

export function resetPowerUps(s: EngineState) {
  s.powerUps = [];
  s.activePowerUp = null;
  s.powerUpTimer = 0;
  s.powerUpsCollected = 0;
  s.nextPowerUpDist = 4500 + s.rand('bonuses') * 3000;
  s.callbacks.onPowerUpChange('none', 0);
}

/**
 * Hangs a power-up above a new obstacle when one is due. It only depends on the distance, so that
 * everyone finds the same ones on the same course.
 */
export function trySpawnPowerUp(s: EngineState, obs: Obstacle) {
  if (obs.kind === 'air-flyer' || s.scrollDist < s.nextPowerUpDist) return;
  s.nextPowerUpDist = s.scrollDist + 12000 + s.rand('bonuses') * 5000;
  let kind = KINDS[Math.floor(s.rand('bonuses') * KINDS.length)];
  if (kind === 'shield' && s.activeModifiers.includes('hardcore-zero-error')) kind = 'double-coins';
  const x = obs.x + obs.width / 2;
  const y = obs.height + 50;
  // It takes the place of the coins above the obstacle
  s.coins = s.coins.filter((coin) => Math.abs(coin.x - x) > 60 || coin.y < obs.height);
  s.powerUps.push({ kind, x, y });
}

/** How fast time goes by: the whole game slows down, so the course stays exactly the same. */
export function getTimeScale(s: EngineState): number {
  if (s.activePowerUp !== 'slow-motion' || s.gameState !== 'PLAYING') return 1;
  return 1 - (1 - SLOW_FACTOR) * Math.min(1, s.powerUpTimer / SLOW_RELEASE);
}

function pickUp(s: EngineState, kind: PowerUpKind) {
  s.powerUpsCollected += 1;
  let label = s.labels.powerUps[kind];
  if (kind !== 'shield') {
    s.activePowerUp = kind;
    s.powerUpTimer = DURATIONS[kind];
  } else if (s.shieldActive) {
    s.runCoins += SPARE_SHIELD_COINS;
    s.callbacks.onRunCoinsChange(s.runCoins);
    label = s.labels.spareShield(SPARE_SHIELD_COINS);
  } else {
    s.shieldActive = true;
    s.callbacks.onShieldChange(true);
  }
  soundSynth.playUnlock();
  const y = s.groundY - s.dino.y - s.dino.height / 2;
  spawnCallout(s, label, s.dino.x + 30, y - 50, POWER_UP_COLORS[kind]);
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10;
    spawnParticle(
      s,
      s.dino.x + 24,
      y,
      Math.cos(angle) * 120,
      Math.sin(angle) * 120 - 20,
      4,
      0.36,
      i % 2 === 0 ? POWER_UP_COLORS[kind] : '#FFFFFF',
      'burst',
    );
  }
}

/** Runs the timer, moves the power-ups and picks them up. */
export function updatePowerUps(s: EngineState, dt: number, effectiveSpeed: number) {
  if (s.activePowerUp) {
    s.powerUpTimer = Math.max(0, s.powerUpTimer - dt);
    if (s.powerUpTimer === 0) {
      s.activePowerUp = null;
      s.callbacks.onPowerUpChange('none', 0);
    } else {
      s.callbacks.onPowerUpChange(s.activePowerUp, s.powerUpTimer / DURATIONS[s.activePowerUp]);
    }
  }

  const left = s.dino.x - RADIUS;
  const right = s.dino.x + s.dino.width + RADIUS;
  const bottom = s.dino.y - RADIUS;
  const top = s.dino.y + s.dino.height + RADIUS;
  s.powerUps = s.powerUps.filter((item) => {
    item.x -= effectiveSpeed * dt;
    const touched =
      item.x > left &&
      item.x < right &&
      item.y > bottom &&
      item.y < top &&
      isOnCeiling(s, item.x) === s.onCeiling;
    if (touched) pickUp(s, item.kind);
    return !touched && item.x > -40;
  });
}
