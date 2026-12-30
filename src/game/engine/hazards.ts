import { HazardAlertKind, Hitbox } from '../types';
import {
  checkAnyCollision,
  getMinBoxDistance,
  shatterShield,
  triggerCollision,
} from './collisions';
import { registerNearMiss } from './combo';
import { EXIT_DISTANCE, HAZARD_REVEAL_TRAVEL } from './constants';
import { isOnCeiling, mirrorY } from './gravity';
import { spawnDustBurst, spawnParticle } from './particles';
import { EngineState } from './state';

/** The log rolls towards the dino, a little faster than the track */
export const LOG_SPEED_MULT = 1.08;
const PUFFER_SMALL = 20;
const PUFFER_BIG = 42;

export function setHazardAlert(s: EngineState, next: HazardAlertKind) {
  if (s.activeHazardAlert !== next) {
    s.activeHazardAlert = next;
    s.callbacks.onHazardChange(next);
  }
}

export function triggerWorldHazard(s: EngineState, effectiveSpeed: number) {
  const frenzyFactor = s.frenzyPhase === 'active' ? 0.65 : 1.0;
  const chaosFactor = s.activeModifiers.includes('chaos-waves') ? 0.65 : 1.0;
  const cooldownFactor = frenzyFactor * chaosFactor;
  if (s.world.id === 'classic-desert') {
    s.weatherAlertTimer = 3.6;
    setHazardAlert(s, 'sandstorm');
    s.hazardCooldown = (16 + s.rand('hazards') * 6) * cooldownFactor;
  } else if (s.world.id === 'volcanic-cinder') {
    const startX = s.width + 60;
    const eruptIn = Math.min(0.72, HAZARD_REVEAL_TRAVEL / effectiveSpeed);
    s.hazards.push({
      id: s.hazardIdCounter++,
      kind: 'magma-plume',
      x: startX,
      y: 0,
      vx: 0,
      vy: 0,
      width: 28,
      height: 46,
      timer: eruptIn,
      maxTimer: eruptIn,
      warned: true,
      erupted: false,
      passed: false,
      minClearance: 999,
    });
    setHazardAlert(s, 'eruption');
    s.hazardCooldown = (10 + s.rand('hazards') * 5) * cooldownFactor;
  } else if (s.world.id === 'arctic-glacier') {
    const dir: HazardAlertKind = s.rand('hazards') < 0.5 ? 'tailwind' : 'headwind';
    s.weatherAlertTimer = 3.8;
    setHazardAlert(s, dir);
    s.hazardCooldown = (14 + s.rand('hazards') * 5) * cooldownFactor;
  } else if (s.world.id === 'kyoto-dusk') {
    const sx = s.width + 45;
    s.hazards.push({
      id: s.hazardIdCounter++,
      kind: 'sakura-swirl',
      x: sx,
      y: 66,
      vx: 0,
      vy: 0,
      width: 36,
      height: 36,
      timer: 4,
      maxTimer: 4,
      warned: false,
      erupted: true,
      passed: true,
      minClearance: 999,
    });
    // Boost active flyers wave slightly & spawn 2 trailing coins
    for (const obs of s.obstacles) {
      if (obs.kind === 'air-flyer') {
        obs.waveAmp = Math.max(obs.waveAmp, 12);
      }
    }
    for (let c = 0; c < 2; c++) {
      s.coins.push({
        id: s.coinIdCounter++,
        x: sx + 32 + c * 28,
        y: 66,
        radius: 9,
        collected: false,
        bobOffset: c * 0.6,
      });
    }
    s.weatherAlertTimer = 3.2;
    setHazardAlert(s, 'sakura-wind');
    s.hazardCooldown = (12 + s.rand('hazards') * 5) * cooldownFactor;
  } else if (s.world.id === 'lunar-orbit') {
    const startY = 300;
    const vx = -s.speed * 0.72;
    const landIn = Math.min(1.15, HAZARD_REVEAL_TRAVEL / -vx);
    const vy = -startY / landIn;
    s.hazards.push({
      id: s.hazardIdCounter++,
      kind: 'lunar-meteor',
      x: s.width + 20,
      y: startY,
      vx,
      vy,
      width: 24,
      height: 24,
      timer: 4,
      maxTimer: 4,
      warned: true,
      erupted: true,
      passed: false,
      minClearance: 999,
    });
    setHazardAlert(s, 'meteor');
    s.hazardCooldown = (9.5 + s.rand('hazards') * 5) * cooldownFactor;
  } else if (s.world.id === 'primal-jungle') {
    s.hazards.push({
      id: s.hazardIdCounter++,
      kind: 'rolling-log',
      x: s.width + 60,
      y: 0,
      vx: 0,
      vy: 0,
      width: 32,
      height: 32,
      timer: 4,
      maxTimer: 4,
      warned: true,
      erupted: true,
      passed: false,
      minClearance: 999,
    });
    setHazardAlert(s, 'log');
    s.hazardCooldown = (10 + s.rand('hazards') * 5) * cooldownFactor;
  } else if (s.world.id === 'sunken-reef') {
    // Fully puffed up well before the dino gets there
    const inflateIn = Math.min(0.8, HAZARD_REVEAL_TRAVEL / effectiveSpeed);
    s.hazards.push({
      id: s.hazardIdCounter++,
      kind: 'puffer-fish',
      x: s.width + 60,
      y: 0,
      vx: 0,
      vy: 0,
      width: 40,
      height: PUFFER_SMALL,
      timer: inflateIn,
      maxTimer: inflateIn,
      warned: true,
      erupted: true,
      passed: false,
      minClearance: 999,
    });
    setHazardAlert(s, 'puffer');
    s.hazardCooldown = (10 + s.rand('hazards') * 5) * cooldownFactor;
  }
}

/** These worlds send something to jump over; the others change the weather. */
function hasGroundHazard(s: EngineState): boolean {
  return (
    s.world.id === 'volcanic-cinder' ||
    s.world.id === 'lunar-orbit' ||
    s.world.id === 'primal-jungle' ||
    s.world.id === 'sunken-reef'
  );
}

function isHazardDue(s: EngineState, courseProgress: number): boolean {
  const hasChaos = s.activeModifiers.includes('chaos-waves');
  return (
    s.hazardCooldown <= 0 &&
    courseProgress >= (hasChaos ? 35 : 60) &&
    s.headStartTimer <= 0 &&
    s.specialEventKind !== 'alpha-boss' &&
    !s.gravityPortal
  );
}

/**
 * Sends a lava plume, a meteor, a log or a puffer fish in place of the next obstacle when one is due, so that it
 * never lands right against another one. Returns the distance to the obstacle after it, or null.
 */
export function trySpawnGroundHazard(
  s: EngineState,
  courseProgress: number,
  effectiveSpeed: number,
): number | null {
  if (!hasGroundHazard(s) || s.queuedHighFlyer || !isHazardDue(s, courseProgress)) return null;
  triggerWorldHazard(s, effectiveSpeed);
  s.lastHazardDist = s.scrollDist;
  // A meteor lands a little further than where it appears
  const drift = s.world.id === 'lunar-orbit' ? 150 : 0;
  return 268 + effectiveSpeed * 0.31 + drift;
}

/** Weather timer and countdown to the next hazard. */
export function updateHazardSpawner(
  s: EngineState,
  dt: number,
  courseProgress: number,
  effectiveSpeed: number,
) {
  if (s.weatherAlertTimer > 0) {
    s.weatherAlertTimer = Math.max(0, s.weatherAlertTimer - dt);
    if (s.weatherAlertTimer === 0 && s.hazards.length === 0) {
      setHazardAlert(s, 'none');
    }
  }

  s.hazardCooldown -= dt;
  if (!hasGroundHazard(s) && isHazardDue(s, courseProgress) && s.nextObstacleDist > 120) {
    triggerWorldHazard(s, effectiveSpeed);
    s.lastHazardDist = s.scrollDist;
  }
}

/** Moves lava plumes, meteors, logs, puffer fish and swirls. Returns false when the run is over. */
export function updateHazards(
  s: EngineState,
  dt: number,
  effectiveSpeed: number,
  dinoBoxes: Hitbox[],
): boolean {
  const dinoLeftBound = s.dino.x - 16;
  const dinoRightBound = s.dino.x + s.dino.width + 16;

  for (let i = s.hazards.length - 1; i >= 0; i--) {
    const h = s.hazards[i];
    if (h.kind === 'magma-plume') {
      h.x -= effectiveSpeed * dt;
      h.timer -= dt;
      if (!h.erupted) {
        if (Math.random() > 0.35) {
          spawnParticle(
            s,
            h.x + Math.random() * h.width,
            s.groundY - 2,
            -effectiveSpeed * 0.3,
            -40 - Math.random() * 55,
            3,
            0.3,
            '#FB923C',
            'dust',
          );
        }
        if (h.timer <= 0) {
          h.erupted = true;
          h.height = 46;
          for (let k = 0; k < 8; k++) {
            spawnParticle(
              s,
              h.x + h.width * 0.5,
              s.groundY - 12,
              -effectiveSpeed * 0.25 + (Math.random() - 0.5) * 80,
              -120 - Math.random() * 140,
              3.5,
              0.36,
              k % 2 === 0 ? '#FDE047' : '#F97316',
              'burst',
            );
          }
        }
      } else {
        const hBox: Hitbox = {
          x: h.x + 4,
          y: s.groundY - h.height + 6,
          w: Math.max(8, h.width - 8),
          h: Math.max(10, h.height - 6),
        };
        if (s.invulnerableTimer <= 0 && checkAnyCollision(dinoBoxes, hBox)) {
          if (s.shieldActive) {
            shatterShield(s, h.x + h.width * 0.5, s.groundY - h.height * 0.5);
            s.hazards.splice(i, 1);
            if (s.hazards.length === 0 && s.weatherAlertTimer <= 0) {
              setHazardAlert(s, 'none');
            }
            continue;
          }
          triggerCollision(s);
          return false;
        }
        if (!h.passed && h.x < dinoRightBound && h.x + h.width > dinoLeftBound) {
          const clearance = getMinBoxDistance(dinoBoxes, hBox);
          if (clearance < h.minClearance) h.minClearance = clearance;
        }
      }
      if (!h.passed && h.x + h.width < s.dino.x) {
        h.passed = true;
        if (h.erupted && h.minClearance > 0 && h.minClearance <= 26) {
          registerNearMiss(s);
        }
      }
    } else if (h.kind !== 'sakura-swirl') {
      if (h.kind === 'rolling-log') {
        h.x -= effectiveSpeed * LOG_SPEED_MULT * dt;
      } else if (h.kind === 'puffer-fish') {
        h.x -= effectiveSpeed * dt;
        h.timer = Math.max(0, h.timer - dt);
        h.height = PUFFER_BIG - (PUFFER_BIG - PUFFER_SMALL) * (h.timer / h.maxTimer);
      } else if (h.y > 0) {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (Math.random() > 0.3) {
          spawnParticle(
            s,
            h.x + h.width * 0.5,
            s.groundY - h.y - h.height * 0.5,
            -h.vx * 0.2,
            40,
            3,
            0.25,
            '#38BDF8',
            'dust',
          );
        }
        if (h.y <= 0) {
          h.y = 0;
          h.erupted = true;
          s.shakeTimer = Math.max(s.shakeTimer, 0.14);
          s.shakeIntensity = 3.5;
          spawnDustBurst(s, h.x + h.width * 0.5, s.groundY, 8);
        }
      } else {
        h.x -= effectiveSpeed * dt;
      }
      const hBox: Hitbox = {
        x: h.x + 3,
        y: s.groundY - h.y - h.height + 3,
        w: Math.max(8, h.width - 6),
        h: Math.max(8, h.height - 6),
      };
      if (s.invulnerableTimer <= 0 && checkAnyCollision(dinoBoxes, hBox)) {
        if (s.shieldActive) {
          shatterShield(s, h.x + h.width * 0.5, s.groundY - h.y - h.height * 0.5);
          s.hazards.splice(i, 1);
          if (s.hazards.length === 0 && s.weatherAlertTimer <= 0) {
            setHazardAlert(s, 'none');
          }
          continue;
        }
        triggerCollision(s);
        return false;
      }
      if (!h.passed && h.x < dinoRightBound && h.x + h.width > dinoLeftBound) {
        const clearance = getMinBoxDistance(dinoBoxes, hBox);
        if (clearance < h.minClearance) h.minClearance = clearance;
      }
      if (!h.passed && h.x + h.width < s.dino.x) {
        h.passed = true;
        if (h.minClearance > 0 && h.minClearance <= 26) {
          registerNearMiss(s);
        }
      }
    } else {
      h.x -= effectiveSpeed * 1.12 * dt;
      h.y = 66 + Math.sin(s.timeSec * 5 + h.id) * 14;
      if (Math.random() > 0.3) {
        spawnParticle(
          s,
          h.x,
          isOnCeiling(s, h.x) ? mirrorY(s, s.groundY - h.y) : s.groundY - h.y,
          -effectiveSpeed * 0.4,
          (Math.random() - 0.5) * 40,
          4,
          0.45,
          '#F472B6',
          'ambient',
          4,
        );
      }
    }

    if (h.x + h.width < s.dino.x - EXIT_DISTANCE) {
      s.hazards.splice(i, 1);
      if (s.hazards.length === 0 && s.weatherAlertTimer <= 0) {
        setHazardAlert(s, 'none');
      }
    }
  }
  return true;
}
