import { Hitbox, Obstacle, ObstacleKind } from '../types';
import {
  checkAnyCollision,
  getMinBoxDistance,
  getObstacleHitbox,
  shatterShield,
  triggerCollision,
} from './collisions';
import { registerNearMiss } from './combo';
import { EXIT_DISTANCE, LOOKAHEAD } from './constants';
import { trySpawnPortal } from './gravity';
import { trySpawnGroundHazard } from './hazards';
import { trySpawnPowerUp } from './powerUps';
import { EngineState } from './state';

export function spawnObstacle(s: EngineState, score: number): Obstacle {
  const tier = s.difficultyTier;
  const hasChaos = s.activeModifiers.includes('chaos-waves');
  const canSpawnFlyer = score >= (hasChaos ? 45 : 85);
  const canSpawnCluster = score >= (hasChaos ? 40 : 75);
  const inFrenzy = s.frenzyPhase === 'active';

  let kind: ObstacleKind = 'ground-small';
  let forceHighFlyer = false;

  if (s.queuedHighFlyer) {
    s.queuedHighFlyer = false;
    kind = 'air-flyer';
    forceHighFlyer = true;
  } else {
    const flyerChance = canSpawnFlyer
      ? Math.min(0.52, (inFrenzy ? 0.28 : hasChaos ? 0.24 : 0.16) + (tier - 1) * 0.07)
      : 0;
    const clusterChance = canSpawnCluster ? Math.min(0.32, 0.14 + (tier - 1) * 0.04) : 0;
    const roll = s.rand('obstacles');

    if (roll < flyerChance) {
      kind = 'air-flyer';
    } else if (roll < flyerChance + clusterChance) {
      kind = 'ground-cluster';
    } else if (roll < flyerChance + clusterChance + 0.34) {
      kind = 'ground-tall';
    } else {
      kind = 'ground-small';
    }
  }

  let width = 28;
  let height = 38;
  let y = 0;
  let waveAmp = 0;
  let speedMult = 1.0;
  const variant = Math.floor(s.rand('obstacles') * 3);

  if (kind === 'ground-small') {
    width = variant === 1 ? 38 : 26;
    height = 36;
  } else if (kind === 'ground-tall') {
    width = 30;
    height = 52;
  } else if (kind === 'ground-cluster') {
    width = 62;
    height = 44;
  } else if (kind === 'air-flyer') {
    width = 46;
    height = 30;
    if (forceHighFlyer) {
      y = s.rand('obstacles') < 0.5 ? 74 : 98;
    } else {
      const altitudes = tier >= 3 ? [18, 38, 74, 98, 86] : [18, 38, 72];
      y = altitudes[Math.floor(s.rand('obstacles') * altitudes.length)];
    }
    const isHigh = y >= 70;
    speedMult = isHigh ? 1.1 + (tier - 1) * 0.025 : 1.06 + (tier - 1) * 0.015;
    waveAmp = isHigh && (tier >= 3 || inFrenzy) ? 6 + s.rand('obstacles') * 5 : 0;
  }

  const obsX = s.dino.x + LOOKAHEAD + 40;
  const obs: Obstacle = {
    id: s.obstacleIdCounter++,
    kind,
    variant,
    x: obsX,
    y,
    baseY: y,
    waveAmp,
    wavePhase: s.rand('obstacles') * Math.PI * 2,
    speedMult,
    width,
    height,
    flapTimer: 0,
    flapFrame: 0,
    passed: false,
    minClearance: 999,
  };
  s.obstacles.push(obs);

  if (s.rand('obstacles') < 0.62) {
    if (kind === 'air-flyer') {
      const coinY = y >= 36 ? 20 : 94;
      for (let c = 0; c < 2; c++) {
        s.coins.push({
          id: s.coinIdCounter++,
          x: obsX + 10 + c * 28,
          y: coinY,
          radius: 9,
          collected: false,
          bobOffset: c * 0.7,
        });
      }
    } else if (s.rand('obstacles') < 0.6) {
      const peakY = height + 44;
      s.coins.push(
        {
          id: s.coinIdCounter++,
          x: obsX - 18,
          y: peakY - 14,
          radius: 9,
          collected: false,
          bobOffset: 0,
        },
        {
          id: s.coinIdCounter++,
          x: obsX + width * 0.5,
          y: peakY,
          radius: 9,
          collected: false,
          bobOffset: 0.6,
        },
        {
          id: s.coinIdCounter++,
          x: obsX + width + 18,
          y: peakY - 14,
          radius: 9,
          collected: false,
          bobOffset: 1.2,
        },
      );
    } else {
      for (let c = 0; c < 3; c++) {
        s.coins.push({
          id: s.coinIdCounter++,
          x: obsX + width + 95 + c * 28,
          y: 22,
          radius: 9,
          collected: false,
          bobOffset: c * 0.5,
        });
      }
    }
  }

  return obs;
}

/** Spawns the next obstacle and decides how far the following one is. None during the boss. */
export function updateObstacleSpawner(
  s: EngineState,
  dt: number,
  courseProgress: number,
  effectiveSpeed: number,
) {
  const hasChaos = s.activeModifiers.includes('chaos-waves');
  const isBossEncounter = s.specialEventKind === 'alpha-boss';
  if (!isBossEncounter) {
    s.nextObstacleDist -= effectiveSpeed * dt;
    if (s.nextObstacleDist <= 0) {
      const gapAfterOther =
        trySpawnPortal(s, effectiveSpeed) ??
        trySpawnGroundHazard(s, courseProgress, effectiveSpeed);
      if (gapAfterOther !== null) {
        s.nextObstacleDist = gapAfterOther;
        return;
      }
      const spawned = spawnObstacle(s, courseProgress);
      trySpawnPowerUp(s, spawned);
      const tierTighten = (s.difficultyTier - 1) * 16;
      const rawMinGap = Math.max(200, 268 - tierTighten) + effectiveSpeed * 0.31;
      const rawMaxGap = rawMinGap + Math.max(95, 225 - (s.difficultyTier - 1) * 28);
      const frenzyTighten = s.frenzyPhase === 'active' ? 0.78 : 1.0;
      const chaosTighten = hasChaos ? 0.82 : 1.0;
      const starfallRelax =
        s.specialEventKind === 'starfall' && s.specialEventPhase === 'active' ? 1.25 : 1.0;
      const gapScale = frenzyTighten * chaosTighten * starfallRelax;
      const minGap = Math.max(175 + effectiveSpeed * 0.22, rawMinGap * gapScale);
      const maxGap = Math.max(minGap + 55, rawMaxGap * gapScale);

      if (
        (s.difficultyTier >= 3 || s.frenzyPhase === 'active') &&
        spawned.kind !== 'air-flyer' &&
        s.rand('obstacles') < (s.frenzyPhase === 'active' ? 0.38 : 0.28)
      ) {
        s.queuedHighFlyer = true;
        s.nextObstacleDist = Math.max(205, 230 + (effectiveSpeed - s.world.baseSpeed) * 0.16);
      } else {
        s.nextObstacleDist = minGap + s.rand('obstacles') * (maxGap - minGap);
      }
    }
  }
}

/** Moves obstacles, near misses and collisions. Returns false when the run is over. */
export function updateObstacles(
  s: EngineState,
  dt: number,
  effectiveSpeed: number,
  dinoBoxes: Hitbox[],
): boolean {
  const dinoLeftBound = s.dino.x - 16;
  const dinoRightBound = s.dino.x + s.dino.width + 16;

  for (let i = s.obstacles.length - 1; i >= 0; i--) {
    const obs = s.obstacles[i];
    const obsSpeed = effectiveSpeed * obs.speedMult;
    obs.x -= obsSpeed * dt;

    if (obs.kind === 'air-flyer') {
      if (obs.waveAmp > 0) {
        obs.y = obs.baseY + Math.sin(s.runTimeSec * 3.6 + obs.wavePhase) * obs.waveAmp;
      }
      obs.flapTimer += dt;
      if (obs.flapTimer >= 0.14) {
        obs.flapTimer = 0;
        obs.flapFrame = obs.flapFrame === 0 ? 1 : 0;
      }
    }

    const obsBox = getObstacleHitbox(s, obs);
    if (s.invulnerableTimer <= 0 && checkAnyCollision(dinoBoxes, obsBox)) {
      if (s.shieldActive) {
        shatterShield(s, obs.x + obs.width * 0.5, s.groundY - obs.y - obs.height * 0.5);
        s.obstacles.splice(i, 1);
        continue;
      }
      triggerCollision(s);
      return false;
    }

    if (!obs.passed && obs.x < dinoRightBound && obs.x + obs.width > dinoLeftBound) {
      const clearance = getMinBoxDistance(dinoBoxes, obsBox);
      if (clearance < obs.minClearance) {
        obs.minClearance = clearance;
      }
    }

    if (!obs.passed && obs.x + obs.width < s.dino.x) {
      obs.passed = true;
      s.obstaclesCleared += 1;
      if (obs.minClearance > 0 && obs.minClearance <= 24) {
        registerNearMiss(s);
      }
    }

    if (obs.x + obs.width < s.dino.x - EXIT_DISTANCE) {
      s.obstacles.splice(i, 1);
    }
  }
  return true;
}
