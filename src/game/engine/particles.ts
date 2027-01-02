import { TRAIL_MAP } from '../cosmetics';
import { Particle } from '../types';
import { EngineState } from './state';

export function spawnCallout(s: EngineState, text: string, x: number, y: number, color: string) {
  s.callouts.push({
    text,
    x,
    y,
    vy: -44,
    life: 0,
    maxLife: 0.95,
    color,
  });
}

export function spawnParticle(
  s: EngineState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string,
  kind: Particle['kind'],
  vRot = 0,
) {
  for (let i = 0; i < s.particles.length; i++) {
    const pt = s.particles[i];
    if (!pt.active) {
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = vx;
      pt.vy = vy;
      pt.size = size;
      pt.alpha = 1;
      pt.life = 0;
      pt.maxLife = maxLife;
      pt.color = color;
      pt.kind = kind;
      pt.rotation = Math.random() * Math.PI * 2;
      pt.vRot = vRot;
      return;
    }
  }
}

export function spawnDustBurst(s: EngineState, x: number, y: number, count: number) {
  const p = s.world.palette;
  for (let i = 0; i < count; i++) {
    spawnParticle(
      s,
      x + (Math.random() - 0.5) * 18,
      y - Math.random() * 6,
      -60 - Math.random() * 140,
      -25 - Math.random() * 80,
      2.5 + Math.random() * 3.5,
      0.24 + Math.random() * 0.2,
      i % 2 === 0 ? p.particleColor : p.particleAlt,
      'dust',
    );
  }
}

export function spawnImpactBurst(s: EngineState, x: number, y: number) {
  const p = s.world.palette;
  for (let i = 0; i < 18; i++) {
    const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
    const spd = 90 + Math.random() * 240;
    spawnParticle(
      s,
      x,
      y,
      Math.cos(angle) * spd,
      Math.sin(angle) * spd - 60,
      3 + Math.random() * 4,
      0.38 + Math.random() * 0.25,
      i % 2 === 0 ? p.dinoAccent : p.obstacleSecondary,
      'burst',
      (Math.random() - 0.5) * 8,
    );
  }
}

export function spawnTrailParticle(s: EngineState, activeSpeed: number) {
  const trail = TRAIL_MAP[s.trailId];
  if (!trail || s.trailId === 'none') return;
  const footY = s.groundY - s.dino.y;
  for (let k = 0; k < 2; k++) {
    spawnParticle(
      s,
      s.dino.x + 8 + Math.random() * 10,
      footY - 4 - Math.random() * 12,
      -activeSpeed * 0.35 - Math.random() * 35,
      -12 - Math.random() * 32,
      3 + Math.random() * 2.5,
      0.3 + Math.random() * 0.16,
      k === 0 ? trail.colorPrimary : trail.colorSecondary,
      trail.round ? 'bubble' : 'dust',
      (Math.random() - 0.5) * 6,
    );
  }
}

export function updateAmbientParticles(s: EngineState, dt: number, activeSpeed: number) {
  s.ambientSpawnTimer -= dt;
  if (s.ambientSpawnTimer <= 0) {
    const p = s.world.palette;
    if (s.world.id === 'volcanic-cinder') {
      s.ambientSpawnTimer = 0.08;
      spawnParticle(
        s,
        Math.random() * (s.width + 120),
        s.groundY + 6,
        -activeSpeed * 0.25 - Math.random() * 40,
        -45 - Math.random() * 75,
        2.5 + Math.random() * 3,
        1.4 + Math.random() * 1.2,
        Math.random() > 0.4 ? p.particleColor : p.particleAlt,
        'ambient',
        2,
      );
    } else if (s.world.id === 'arctic-glacier') {
      const windPush =
        s.activeHazardAlert === 'tailwind' ? 140 : s.activeHazardAlert === 'headwind' ? -140 : 0;
      s.ambientSpawnTimer = 0.07;
      spawnParticle(
        s,
        Math.random() * (s.width + 160),
        -8,
        -activeSpeed * 0.22 - 20 - Math.random() * 40 + windPush,
        45 + Math.random() * 55,
        2.5 + Math.random() * 3,
        2.8,
        Math.random() > 0.3 ? p.particleColor : p.particleAlt,
        'ambient',
        1.5,
      );
    } else if (s.world.id === 'kyoto-dusk') {
      s.ambientSpawnTimer = 0.14;
      spawnParticle(
        s,
        Math.random() * (s.width + 180),
        -8,
        -activeSpeed * 0.32 - 30 - Math.random() * 45,
        32 + Math.random() * 35,
        4 + Math.random() * 3,
        3.2,
        Math.random() > 0.3 ? p.particleColor : p.particleAlt,
        'ambient',
        3.5,
      );
    } else if (s.world.id === 'lunar-orbit') {
      s.ambientSpawnTimer = 0.16;
      spawnParticle(
        s,
        s.width + 10,
        Math.random() * (s.groundY - 30) + 15,
        -activeSpeed * 0.55 - Math.random() * 90,
        (Math.random() - 0.5) * 12,
        2 + Math.random() * 2,
        2.2,
        Math.random() > 0.5 ? p.particleColor : p.particleAlt,
        'ambient',
      );
    } else if (s.world.id === 'primal-jungle') {
      s.ambientSpawnTimer = 0.2;
      spawnParticle(
        s,
        Math.random() * (s.width + 160),
        s.groundY - 20 - Math.random() * 190,
        -activeSpeed * 0.18 - Math.random() * 25,
        (Math.random() - 0.5) * 26,
        3 + Math.random() * 1.5,
        2.4,
        Math.random() > 0.35 ? p.particleColor : p.particleAlt,
        'ambient',
        1,
      );
    } else if (s.world.id === 'sunken-reef') {
      // Bubbles on their way up
      s.ambientSpawnTimer = 0.14;
      spawnParticle(
        s,
        Math.random() * (s.width + 200),
        s.groundY - Math.random() * 60,
        -activeSpeed * 0.2 - Math.random() * 20,
        -45 - Math.random() * 60,
        2.5 + Math.random() * 3.5,
        2.6,
        Math.random() > 0.4 ? p.particleColor : p.particleAlt,
        'ambient',
      );
    } else {
      s.ambientSpawnTimer = 0.25;
    }
  }
}

export function updateParticles(s: EngineState, dt: number) {
  for (let i = 0; i < s.particles.length; i++) {
    const pt = s.particles[i];
    if (!pt.active) continue;
    pt.life += dt;
    if (pt.life >= pt.maxLife) {
      pt.active = false;
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rotation += pt.vRot * dt;
    if (pt.kind === 'burst') {
      pt.vy += 650 * dt;
    }
    const progress = pt.life / pt.maxLife;
    pt.alpha = pt.kind === 'ambient' ? Math.sin(progress * Math.PI) * 0.85 : 1 - progress;
  }
}

export function updateCallouts(s: EngineState, dt: number) {
  for (let i = s.callouts.length - 1; i >= 0; i--) {
    const c = s.callouts[i];
    c.life += dt;
    c.y += c.vy * dt;
    if (c.life >= c.maxLife) {
      s.callouts.splice(i, 1);
    }
  }
}

export function initSceneryProps(s: EngineState) {
  s.sceneryProps = [];
  for (let i = 0; i < 6; i++) {
    s.sceneryProps.push({
      x: i * 260 + Math.random() * 120,
      yRatio: 0.14 + (i % 3) * 0.11 + Math.random() * 0.05,
      speedFactor: 0.12 + (i % 3) * 0.05,
      scale: 0.75 + (i % 3) * 0.25,
      variant: i % 3,
    });
  }
}

export function updateSceneryProps(s: EngineState, dt: number, activeSpeed: number) {
  for (const prop of s.sceneryProps) {
    prop.x -= activeSpeed * prop.speedFactor * dt;
    if (prop.x < -120) {
      prop.x = s.width + 60 + Math.random() * 180;
      prop.yRatio = 0.12 + Math.random() * 0.28;
    }
  }
}

/** Snow, ashes or petals of a world that was just left. */
export function clearAmbientParticles(s: EngineState) {
  for (const pt of s.particles) {
    if (pt.kind === 'ambient') pt.active = false;
  }
}
