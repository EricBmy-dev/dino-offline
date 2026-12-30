import { soundSynth } from '../audio';
import { BASE_GRAVITY, JUMP_VELOCITY } from './constants';
import {
  spawnDustBurst,
  spawnParticle,
  spawnTrailParticle,
  updateAmbientParticles,
  updateParticles,
  updateSceneryProps,
} from './particles';
import { EngineState } from './state';

/** The dino strolls and hops on its own behind the menus. */
export function updateLobby(s: EngineState, dt: number) {
  const idleSpeed = 165;
  s.scrollSpeed = idleSpeed;
  s.scrollDist += idleSpeed * dt;

  if (s.dino.isGrounded) {
    s.lobbyHopTimer -= dt;
    if (s.lobbyHopTimer <= 0) {
      s.lobbyHopTimer = 4.2 + Math.random() * 2.6;
      s.dino.isGrounded = false;
      s.dino.vy = 290 * s.world.jumpScale;
      s.dino.squashX = 0.91;
      s.dino.squashY = 1.1;
      spawnDustBurst(s, s.dino.x + 16, s.groundY, 3);
    }
  } else {
    s.dino.vy -= BASE_GRAVITY * s.world.gravityScale * dt;
    s.dino.y += s.dino.vy * dt;
    if (s.dino.y <= 0) {
      s.dino.y = 0;
      s.dino.vy = 0;
      s.dino.isGrounded = true;
      s.dino.squashX = 1.11;
      s.dino.squashY = 0.89;
      spawnDustBurst(s, s.dino.x + 18, s.groundY, 3);
    }
  }

  s.dino.squashX += (1 - s.dino.squashX) * Math.min(1, dt * 14);
  s.dino.squashY += (1 - s.dino.squashY) * Math.min(1, dt * 14);

  s.dino.runTimer += dt;
  if (s.dino.runTimer >= 0.14) {
    s.dino.runTimer = 0;
    s.dino.runFrame = s.dino.runFrame === 0 ? 1 : 0;
    if (s.dino.isGrounded) {
      s.dino.squashX = Math.max(s.dino.squashX, 1.025);
      s.dino.squashY = Math.min(s.dino.squashY, 0.975);
    }
    if (s.trailId !== 'none') {
      spawnTrailParticle(s, idleSpeed);
    } else if (s.dino.isGrounded && Math.random() > 0.65) {
      spawnParticle(
        s,
        s.dino.x + 14,
        s.groundY - 2,
        -idleSpeed * 0.45,
        -16 - Math.random() * 18,
        2,
        0.22,
        s.world.palette.groundDetail,
        'dust',
      );
    }
  }
  updateSceneryProps(s, dt, idleSpeed);
  updateAmbientParticles(s, dt, idleSpeed);
  updateParticles(s, dt);
}

/** Jump, duck, gravity, landing and run cycle. */
export function updatePlayer(s: EngineState, dt: number, effectiveSpeed: number) {
  if (s.dino.jumpBufferTimer > 0) {
    s.dino.jumpBufferTimer = Math.max(0, s.dino.jumpBufferTimer - dt);
  }

  s.dino.isDucking = s.heldDuck && s.dino.isGrounded;
  s.dino.width = s.dino.isDucking ? 58 : 44;
  s.dino.height = s.dino.isDucking ? 30 : 48;

  if (s.dino.isGrounded && s.dino.jumpBufferTimer > 0 && !s.heldDuck) {
    s.dino.isGrounded = false;
    s.dino.isDucking = false;
    s.dino.vy = JUMP_VELOCITY * s.world.jumpScale;
    s.dino.jumpBufferTimer = 0;
    s.dino.squashX = 0.84;
    s.dino.squashY = 1.18;
    spawnDustBurst(s, s.dino.x + 18, s.groundY, 6);
    soundSynth.playJump();
  }

  if (!s.dino.isGrounded) {
    let gravity = BASE_GRAVITY * s.world.gravityScale;
    if (s.activeHazardAlert === 'tailwind') {
      gravity *= 0.88;
    } else if (s.activeHazardAlert === 'headwind') {
      gravity *= 1.12;
    }
    if (s.heldDuck) {
      gravity *= 2.85;
    } else if (!s.heldJump && s.dino.vy > 180) {
      gravity *= 2.25;
    }
    s.dino.vy -= gravity * dt;
    s.dino.y += s.dino.vy * dt;

    if (s.dino.y <= 0) {
      s.dino.y = 0;
      s.dino.vy = 0;
      s.dino.isGrounded = true;
      s.dino.squashX = 1.18;
      s.dino.squashY = 0.84;
      spawnDustBurst(s, s.dino.x + 20, s.groundY, 5);
      soundSynth.playLand();
    }
  }

  s.dino.squashX += (1 - s.dino.squashX) * Math.min(1, dt * 16);
  s.dino.squashY += (1 - s.dino.squashY) * Math.min(1, dt * 16);

  // Run cycle animation & Equipped Trail
  const strideRate = Math.max(0.055, 0.115 - (effectiveSpeed - s.world.baseSpeed) * 0.00009);
  s.dino.runTimer += dt;
  if (s.dino.runTimer >= strideRate) {
    s.dino.runTimer = 0;
    s.dino.runFrame = s.dino.runFrame === 0 ? 1 : 0;
    if (s.trailId !== 'none') {
      spawnTrailParticle(s, effectiveSpeed);
    } else if (s.dino.isGrounded && Math.random() > 0.45) {
      spawnParticle(
        s,
        s.dino.x + 14,
        s.groundY - 2,
        -effectiveSpeed * 0.38,
        -15 - Math.random() * 25,
        2.5,
        0.22,
        s.world.palette.particleColor,
        'dust',
      );
    }
  }
}
