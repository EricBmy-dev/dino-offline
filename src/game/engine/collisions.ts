import { soundSynth } from '../audio';
import { haptics } from '../haptics';
import { Hitbox, Obstacle } from '../types';
import { spawnImpactBurst, spawnParticle } from './particles';
import { EngineState } from './state';

export function getDinoHitboxes(s: EngineState): Hitbox[] {
  const footY = s.groundY - s.dino.y;
  if (s.dino.isDucking && s.dino.isGrounded) {
    return [
      {
        x: s.dino.x + 8,
        y: footY - 25,
        w: 44,
        h: 21,
      },
    ];
  }
  return [
    {
      x: s.dino.x + 21,
      y: footY - 45,
      w: 19,
      h: 15,
    },
    {
      x: s.dino.x + 9,
      y: footY - 32,
      w: 20,
      h: 28,
    },
  ];
}

export function getObstacleHitbox(s: EngineState, obs: Obstacle): Hitbox {
  const baseY = s.groundY - obs.y;
  return {
    x: obs.x + 5,
    y: baseY - obs.height + 5,
    w: Math.max(8, obs.width - 10),
    h: Math.max(10, obs.height - 8),
  };
}

export function checkAnyCollision(boxes: Hitbox[], target: Hitbox): boolean {
  for (const b of boxes) {
    if (
      b.x < target.x + target.w &&
      b.x + b.w > target.x &&
      b.y < target.y + target.h &&
      b.y + b.h > target.y
    ) {
      return true;
    }
  }
  return false;
}

export function getMinBoxDistance(boxes: Hitbox[], target: Hitbox): number {
  let minD = 999;
  for (const b of boxes) {
    const dx = Math.max(0, Math.max(target.x - (b.x + b.w), b.x - (target.x + target.w)));
    const dy = Math.max(0, Math.max(target.y - (b.y + b.h), b.y - (target.y + target.h)));
    const d = Math.hypot(dx, dy);
    if (d < minD) minD = d;
  }
  return minD;
}

export function shatterShield(s: EngineState, cx: number, cy: number) {
  s.shieldActive = false;
  s.invulnerableTimer = 1.25;
  s.shakeTimer = 0.24;
  s.shakeIntensity = 6;
  s.flashAlpha = 0.28;
  s.callbacks.onShieldChange(false);
  soundSynth.playUnlock();
  haptics.shieldBreak();

  for (let p = 0; p < 14; p++) {
    const ang = (Math.PI * 2 * p) / 14;
    const spd = 110 + Math.random() * 140;
    spawnParticle(
      s,
      cx,
      cy,
      Math.cos(ang) * spd,
      Math.sin(ang) * spd - 40,
      3.5 + Math.random() * 2.5,
      0.38,
      p % 2 === 0 ? '#38BDF8' : '#E0F2FE',
      'burst',
      4,
    );
  }
}

export function triggerCollision(s: EngineState) {
  s.dino.isDead = true;
  // In training the next try follows at once: leave time to see what happened
  s.hitstopTimer = s.steadySpeed > 0 ? 0.5 : 0.065;
  s.shakeTimer = 0.32;
  s.shakeIntensity = 9;
  s.flashAlpha = 0.36;
  spawnImpactBurst(s, s.dino.x + 24, s.groundY - s.dino.y - 24);
  soundSynth.playCrash();
  haptics.crash();
}
