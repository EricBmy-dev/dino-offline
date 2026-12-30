import {
  drawAlphaBoss,
  drawBiomeBanner,
  drawCoin,
  drawDino,
  drawFloatingCallouts,
  drawFrenzyOverlay,
  drawGhostDino,
  drawGravityPortal,
  drawGround,
  drawObstacle,
  drawParticles,
  drawSpecialEventOverlay,
  drawWeatherOverlay,
  drawWorldHazard,
  drawWorldSkyAndParallax,
} from '../sprites';
import { sampleGhost } from './ghost';
import { getCeilingY, getFlipScale, hasGravityPortals, isOnCeiling } from './gravity';
import { LOG_SPEED_MULT } from './hazards';
import { getBossSpeed } from './specialEvents';
import { EngineState } from './state';

const CEILING_THICKNESS = 26;

export function render(s: EngineState) {
  const ctx = s.ctx;
  ctx.save();
  ctx.scale(s.dpr * s.viewScale, s.dpr * s.viewScale);
  // Keep in-game text readable when the camera zooms out on phones
  const textScale = Math.max(1, 1 / s.viewScale);

  // Draw where things will be at this exact moment, between two simulation steps,
  // so motion stays smooth at any refresh rate
  const lead = s.scrollSpeed > 0 ? s.simAccumulator : 0;
  const leadDist = s.scrollSpeed * lead;
  const scroll = s.scrollDist + leadDist;
  const sceneryScroll = scroll + s.scrollOffset;

  if (s.shakeTimer > 0) {
    const decay = s.shakeTimer / 0.32;
    const dx = (Math.random() - 0.5) * 2 * s.shakeIntensity * decay;
    const dy = (Math.random() - 0.5) * 2 * s.shakeIntensity * decay;
    ctx.translate(dx, dy);
  }

  drawWorldSkyAndParallax(
    ctx,
    s.world,
    s.width,
    s.groundY,
    sceneryScroll,
    s.nightBlend,
    s.timeSec,
    s.sceneryProps,
  );

  drawWeatherOverlay(ctx, s.activeHazardAlert, s.width, s.groundY, s.timeSec);
  drawFrenzyOverlay(ctx, s.frenzyPhase, s.width, s.groundY, s.timeSec);
  drawSpecialEventOverlay(
    ctx,
    {
      kind: s.specialEventKind,
      phase: s.specialEventPhase,
      timerRatio: 0,
      bossPass: s.alphaBoss.pass,
      bossTotal: s.alphaBoss.totalPasses,
      bossLane: s.alphaBoss.active ? s.alphaBoss.lane : 'none',
    },
    s.width,
    s.groundY,
    s.timeSec,
  );

  drawGround(ctx, s.world, s.width, s.height, s.groundY, sceneryScroll, s.nightBlend);

  const pivotY = getCeilingY(s) + s.groundY;
  /** Draws something that stands on the ceiling when `flipped`, on the floor otherwise. */
  const onSurface = (flipped: boolean, draw: () => void) => {
    if (!flipped) {
      draw();
      return;
    }
    ctx.save();
    ctx.translate(0, pivotY);
    ctx.scale(1, -1);
    draw();
    ctx.restore();
  };

  if (hasGravityPortals(s)) {
    // The ceiling is the floor of the same world, as a slab hanging in the sky
    onSurface(true, () =>
      drawGround(
        ctx,
        s.world,
        s.width,
        s.groundY + CEILING_THICKNESS,
        s.groundY,
        sceneryScroll,
        s.nightBlend,
      ),
    );
    if (s.gravityPortal) {
      drawGravityPortal(
        ctx,
        s.gravityPortal.x - leadDist,
        s.gravityPortal.toCeiling,
        getCeilingY(s),
        s.groundY,
        s.timeSec,
      );
    }
  }

  // Draw Ghost Runner silhouette behind obstacles and Dino
  if (!s.tutorial && (s.gameState === 'PLAYING' || s.gameState === 'PAUSED')) {
    const ghost = sampleGhost(s, s.runTimeSec + lead);
    if (ghost) {
      const ghostX = s.dino.x + (ghost.d - scroll);
      if (ghostX >= -60 && ghostX <= s.width + 60) {
        onSurface(ghost.onCeiling, () =>
          drawGhostDino(
            ctx,
            ghostX,
            ghost.y,
            ghost.duck,
            s.world,
            s.groundY,
            s.timeSec,
            s.labels.ghost,
            ghost.onCeiling,
            textScale,
          ),
        );
      } else if (ghostX > s.width + 60) {
        const leadMeters = Math.max(1, Math.round((ghost.d - scroll) / 44));
        ctx.save();
        ctx.font = `700 ${11 * textScale}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.fillStyle = s.world.palette.isDarkTheme ? '#38BDF8' : '#0284C7';
        ctx.globalAlpha = 0.78;
        ctx.fillText(`${s.labels.ghost} +${leadMeters}m →`, s.width - 18, s.groundY - 72);
        ctx.restore();
      }
    }
  }

  for (let i = 0; i < s.hazards.length; i++) {
    const h = s.hazards[i];
    const falling = h.kind === 'lunar-meteor' && h.y > 0;
    const speedMult =
      h.kind === 'sakura-swirl' ? 1.12 : h.kind === 'rolling-log' ? LOG_SPEED_MULT : 1;
    const dx = falling ? h.vx * lead : -leadDist * speedMult;
    const dy = falling ? -h.vy * lead * (isOnCeiling(s, h.x) ? -1 : 1) : 0;
    ctx.translate(dx, dy);
    onSurface(isOnCeiling(s, h.x), () => drawWorldHazard(ctx, h, s.groundY, s.timeSec));
    ctx.translate(-dx, -dy);
  }

  for (let i = 0; i < s.obstacles.length; i++) {
    const obs = s.obstacles[i];
    const dx = -leadDist * obs.speedMult;
    ctx.translate(dx, 0);
    onSurface(isOnCeiling(s, obs.x), () =>
      drawObstacle(ctx, obs, s.world, s.groundY, s.nightBlend, s.timeSec),
    );
    ctx.translate(-dx, 0);
  }

  if (s.alphaBoss.active) {
    const dx = s.alphaBoss.phase === 'swoop' ? -getBossSpeed(s.scrollSpeed) * lead : 0;
    ctx.translate(dx, 0);
    onSurface(s.onCeiling, () =>
      drawAlphaBoss(
        ctx,
        s.alphaBoss,
        s.world,
        s.groundY,
        s.timeSec,
        s.labels.alphaDuck,
        s.labels.alphaJump,
        s.onCeiling,
        textScale,
      ),
    );
    ctx.translate(-dx, 0);
  }

  ctx.translate(-leadDist, 0);
  for (let i = 0; i < s.coins.length; i++) {
    const coin = s.coins[i];
    onSurface(isOnCeiling(s, coin.x), () => drawCoin(ctx, coin, s.groundY, s.timeSec));
  }
  ctx.translate(leadDist, 0);

  const simY = s.dino.y;
  if (!s.dino.isGrounded) {
    s.dino.y = Math.max(0, simY + s.dino.vy * lead);
  }

  onSurface(s.onCeiling, () => {
    ctx.save();
    if (s.flipTimer > 0) {
      const middleY = s.groundY - s.dino.y - s.dino.height / 2;
      ctx.translate(0, middleY);
      ctx.scale(1, getFlipScale(s));
      ctx.translate(0, -middleY);
    }
    drawDino(
      ctx,
      s.dino,
      s.world,
      s.groundY,
      s.nightBlend,
      s.skinId,
      s.hatId,
      s.timeSec,
      s.shieldActive,
      s.invulnerableTimer > 0,
      s.gameState === 'TITLE_MENU',
      s.hatTint,
    );
    ctx.restore();
    drawParticles(ctx, s.particles, 'track');
    drawFloatingCallouts(ctx, s.callouts, s.onCeiling, textScale);
  });
  s.dino.y = simY;
  drawParticles(ctx, s.particles, 'ambient');

  if (s.biomeBannerAlpha > 0) {
    drawBiomeBanner(
      ctx,
      s.world,
      s.labels.worldNames[s.world.id],
      s.width,
      s.groundY,
      s.biomeBannerAlpha,
      textScale,
    );
  }

  if (s.flashAlpha > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${s.flashAlpha})`;
    ctx.fillRect(0, 0, s.width, s.height);
  }

  ctx.restore();
}
