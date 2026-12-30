import {
  drawAlphaBoss,
  drawBiomeBanner,
  drawCoin,
  drawDino,
  drawFloatingCallouts,
  drawFrenzyOverlay,
  drawGhostDino,
  drawGround,
  drawObstacle,
  drawParticles,
  drawSpecialEventOverlay,
  drawWeatherOverlay,
  drawWorldHazard,
  drawWorldSkyAndParallax,
} from '../sprites';
import { sampleGhost } from './ghost';
import { getBossSpeed } from './specialEvents';
import { EngineState } from './state';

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

  if (s.shakeTimer > 0) {
    const decay = s.shakeTimer / 0.32;
    const dx = (Math.random() - 0.5) * 2 * s.shakeIntensity * decay;
    const dy = (Math.random() - 0.5) * 2 * s.shakeIntensity * decay;
    ctx.translate(dx, dy);
  }

  const isInverted = s.gameState !== 'TITLE_MENU' && s.activeModifiers.includes('inverted-gravity');
  if (isInverted) {
    const ceilingY = Math.max(88, Math.round(s.height * 0.21));
    const mirrorPivot = ceilingY + s.groundY;
    // Seamless backdrop fill for bottom strip below mirrored sky
    ctx.fillStyle =
      s.world.hasDayNightCycle && s.nightBlend > 0.5
        ? s.world.palette.nightSkyTop
        : s.world.palette.skyTop;
    ctx.fillRect(0, 0, s.width, s.height);
    ctx.save();
    ctx.translate(0, mirrorPivot);
    ctx.scale(1, -1);
  }

  drawWorldSkyAndParallax(
    ctx,
    s.world,
    s.width,
    s.groundY,
    scroll,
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

  drawGround(ctx, s.world, s.width, s.height, s.groundY, scroll, s.nightBlend);

  // Draw Ghost Runner silhouette behind obstacles and Dino
  if (s.gameState === 'PLAYING' || s.gameState === 'PAUSED') {
    const ghost = sampleGhost(s, s.runTimeSec + lead);
    if (ghost) {
      const ghostX = s.dino.x + (ghost.d - scroll);
      if (ghostX >= -60 && ghostX <= s.width + 60) {
        drawGhostDino(
          ctx,
          ghostX,
          ghost.y,
          ghost.duck,
          s.world,
          s.groundY,
          s.timeSec,
          s.labels.ghost,
          isInverted,
          textScale,
        );
      } else if (ghostX > s.width + 60) {
        const leadMeters = Math.max(1, Math.round((ghost.d - scroll) / 44));
        ctx.save();
        ctx.font = `700 ${11 * textScale}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.fillStyle = s.world.palette.isDarkTheme ? '#38BDF8' : '#0284C7';
        ctx.globalAlpha = 0.78;
        if (isInverted) {
          ctx.translate(s.width - 18, s.groundY - 72);
          ctx.scale(1, -1);
          ctx.fillText(`${s.labels.ghost} +${leadMeters}m →`, 0, 0);
        } else {
          ctx.fillText(`${s.labels.ghost} +${leadMeters}m →`, s.width - 18, s.groundY - 72);
        }
        ctx.restore();
      }
    }
  }

  for (let i = 0; i < s.hazards.length; i++) {
    const h = s.hazards[i];
    const falling = h.kind === 'lunar-meteor' && h.y > 0;
    const dx = falling ? h.vx * lead : -leadDist * (h.kind === 'sakura-swirl' ? 1.12 : 1);
    const dy = falling ? -h.vy * lead : 0;
    ctx.translate(dx, dy);
    drawWorldHazard(ctx, h, s.groundY, s.timeSec);
    ctx.translate(-dx, -dy);
  }

  for (let i = 0; i < s.obstacles.length; i++) {
    const dx = -leadDist * s.obstacles[i].speedMult;
    ctx.translate(dx, 0);
    drawObstacle(ctx, s.obstacles[i], s.world, s.groundY, s.nightBlend, s.timeSec);
    ctx.translate(-dx, 0);
  }

  if (s.alphaBoss.active) {
    const dx = s.alphaBoss.phase === 'swoop' ? -getBossSpeed(s.scrollSpeed) * lead : 0;
    ctx.translate(dx, 0);
    drawAlphaBoss(
      ctx,
      s.alphaBoss,
      s.world,
      s.groundY,
      s.timeSec,
      s.labels.alphaDuck,
      s.labels.alphaJump,
      isInverted,
      textScale,
    );
    ctx.translate(-dx, 0);
  }

  ctx.translate(-leadDist, 0);
  for (let i = 0; i < s.coins.length; i++) {
    drawCoin(ctx, s.coins[i], s.groundY, s.timeSec);
  }
  ctx.translate(leadDist, 0);

  const simY = s.dino.y;
  if (!s.dino.isGrounded) {
    s.dino.y = Math.max(0, simY + s.dino.vy * lead);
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
  s.dino.y = simY;
  drawParticles(ctx, s.particles);
  drawFloatingCallouts(ctx, s.callouts, isInverted, textScale);

  if (isInverted) {
    ctx.restore();
  }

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
