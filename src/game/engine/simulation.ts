import { computeModifierCoinMultiplier } from '../modifiers';
import { updateCoins } from './coins';
import { getDinoHitboxes } from './collisions';
import { updateComboTimer } from './combo';
import { FRENZY_STEP_SCORE, LOOKAHEAD, SPECIAL_EVENT_STEP_SCORE } from './constants';
import { updateFrenzy } from './frenzy';
import { updateGhost } from './ghost';
import { updateGravity } from './gravity';
import { setHazardAlert, updateHazards, updateHazardSpawner } from './hazards';
import { updateObstacles, updateObstacleSpawner } from './obstacles';
import {
  spawnParticle,
  updateAmbientParticles,
  updateCallouts,
  updateParticles,
  updateSceneryProps,
} from './particles';
import { updateLobby, updatePlayer } from './player';
import { resetPowerUps, updatePowerUps } from './powerUps';
import { updateRelay } from './relay';
import { reportDifficulty, updateScore } from './score';
import { emitSpecialEventStatus, updateSpecialEvents } from './specialEvents';
import { createInitialDino, EngineState } from './state';
import { setTutorialPrompt, updateTutorial, updateTutorialPrompt } from './tutorial';

/** Back to a clean track, for a new run or for the menus. */
export function resetEntities(
  s: EngineState,
  forPlay: boolean,
  useShield: boolean,
  useHeadStart: boolean,
) {
  if (!forPlay) {
    s.activeModifiers = [];
    s.steadySpeed = 0;
    s.startProgress = 0;
  }
  const hasTurbo = forPlay && s.activeModifiers.includes('turbo-15');
  const hasChaos = forPlay && s.activeModifiers.includes('chaos-waves');

  s.dino = createInitialDino();
  s.dino.x = s.width - LOOKAHEAD;
  s.obstacles = [];
  s.coins = [];
  s.hazards = [];
  s.callouts = [];
  s.speed = s.world.baseSpeed * (s.steadySpeed || (hasTurbo ? 1.5 : 1));
  s.peakSpeed = s.speed;
  s.scrollDist = 0;
  s.scrollOffset = 0;
  s.tutorial = null;
  setTutorialPrompt(s, 'none');
  s.distanceScore = 0;
  s.runTimeSec = 0;
  s.lobbyHopTimer = 3.2 + Math.random() * 2.0;
  s.lastReportedScore = 0;
  s.lastMilestoneHundred = 0;
  s.milestoneFlashTimer = 0;
  s.obstaclesCleared = 0;
  s.runCoins = 0;
  s.trackCoins = 0;
  s.difficultyTier = 1;
  s.lastReportedMult = hasTurbo ? 1.5 : 1.0;
  s.queuedHighFlyer = false;
  s.shieldActive = forPlay && useShield;
  s.headStartTimer = forPlay && useHeadStart ? 1.75 : 0;
  s.invulnerableTimer = forPlay && useHeadStart ? 2.25 : 0;
  s.nightBlend = 0;
  s.hitstopTimer = 0;
  s.shakeTimer = 0;
  s.shakeIntensity = 0;
  s.flashAlpha = 0;
  s.biomeBannerAlpha = 0;
  s.nextObstacleDist = forPlay ? (useHeadStart ? 560 : 460) : 999999;
  s.heldJump = false;
  s.heldDuck = false;

  s.nearMissCombo = 0;
  s.nearMissCount = 0;
  s.maxCombo = 0;
  s.comboTimer = 0;
  s.lastReportedCombo = 0;

  s.frenzyPhase = 'none';
  s.frenzyTimer = 0;
  s.frenzyWaveCount = 0;
  s.frenziesCleared = 0;
  s.frenzyBonusCoins = 0;
  s.nextFrenzyScore = FRENZY_STEP_SCORE;

  s.specialEventKind = 'none';
  s.specialEventPhase = 'none';
  s.specialEventTimer = 0;
  s.nextEventScore = SPECIAL_EVENT_STEP_SCORE;
  s.eventCycleIndex = 0;
  s.starfallCoinTimer = 0;
  s.eventsCleared = 0;
  s.bossesDefeated = 0;
  s.alphaBoss.active = false;
  s.alphaBoss.pass = 0;

  s.hazardCooldown = (7 + s.rand('hazards') * 4) * (hasChaos ? 0.65 : 1.0);
  s.weatherAlertTimer = 0;
  s.lastHazardDist = -Infinity;
  setHazardAlert(s, 'none');
  resetPowerUps(s);

  s.onCeiling = false;
  s.gravityPortal = null;
  s.nextPortalDist = 0;
  s.flipTimer = 0;

  s.ghostRecording = forPlay ? [{ d: 0, y: 0 }] : [];
  s.ghostSampleAccum = 0;
  s.wasGhostAhead = null;
  s.hadGhostAtStart = forPlay && s.ghostPlayback.length >= 2;

  for (const pt of s.particles) {
    if (pt.kind !== 'ambient') pt.active = false;
  }

  s.callbacks.onScoreChange(0, false);
  s.callbacks.onRunCoinsChange(0);
  s.callbacks.onDifficultyChange(1, hasTurbo ? 1.5 : 1.0);
  s.callbacks.onShieldChange(s.shieldActive);
  s.callbacks.onComboChange(0, 0, 0);
  s.callbacks.onFrenzyChange('none', 0, 0);
  emitSpecialEventStatus(s);
}

/** One simulation step. */
export function update(s: EngineState, dt: number) {
  s.timeSec += dt;
  s.scrollSpeed = 0;

  if (s.flashAlpha > 0) {
    s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.4);
  }
  if (s.shakeTimer > 0) {
    s.shakeTimer = Math.max(0, s.shakeTimer - dt);
  }
  if (s.biomeBannerAlpha > 0) {
    s.biomeBannerAlpha = Math.max(0, s.biomeBannerAlpha - dt * 0.72);
  }

  if (s.gameState === 'PAUSED') return;

  if (s.hitstopTimer > 0) {
    s.hitstopTimer = Math.max(0, s.hitstopTimer - dt);
    if (s.hitstopTimer === 0) finishRun(s);
    return;
  }

  if (s.gameState === 'TITLE_MENU') {
    updateLobby(s, dt);
    return;
  }

  if (s.gameState === 'GAME_OVER') {
    updateParticles(s, dt);
    updateCallouts(s, dt);
    return;
  }

  if (s.tutorial) updateTutorial(s, s.tutorial, dt);
  else updateRun(s, dt);
}

function finishRun(s: EngineState) {
  const finalScore = Math.floor(s.distanceScore);
  const isNewBest = finalScore > s.highScore;
  if (isNewBest) {
    s.highScore = finalScore;
  }
  s.gameState = 'GAME_OVER';
  const baseBonus = finalScore / 30;
  const distanceBonusCoins = Math.floor(baseBonus * (1 + s.coinGreedLevel * 0.25));
  const modMult = computeModifierCoinMultiplier(s.activeModifiers);
  const totalCoinsEarned = Math.round((s.runCoins + distanceBonusCoins) * modMult);
  const peakMultiplier = Number((s.peakSpeed / s.world.baseSpeed).toFixed(1));
  s.callbacks.onGameOver(
    {
      mode: s.mode,
      score: finalScore,
      obstaclesCleared: s.obstaclesCleared,
      peakSpeed: Math.round(s.peakSpeed),
      peakMultiplier,
      difficultyTier: s.difficultyTier,
      isNewBest,
      coinsCollected: s.runCoins,
      trackCoins: s.trackCoins,
      distanceBonusCoins,
      totalCoinsEarned,
      nearMissCount: s.nearMissCount,
      maxCombo: s.maxCombo,
      worldsVisited: [...s.worldsVisited],
      frenziesCleared: s.frenziesCleared,
      frenzyBonusCoins: s.frenzyBonusCoins,
      beatGhost: s.hadGhostAtStart && isNewBest,
      eventsCleared: s.eventsCleared,
      bossesDefeated: s.bossesDefeated,
      modifiers: [...s.activeModifiers],
      powerUpsCollected: s.powerUpsCollected,
      // The relay changes world with the score: its course cannot be replayed
      courseSeed: s.mode === 'relay' ? null : s.runSeed,
    },
    s.ghostRecording,
  );
}

/** Current track speed, after acceleration, sandstorm and frenzy. */
function updateSpeed(s: EngineState, dt: number, nextTier: number): number {
  const hasTurbo = s.activeModifiers.includes('turbo-15');
  const hasHardcore = s.activeModifiers.includes('hardcore-zero-error');

  if (s.steadySpeed > 0) {
    s.speed = s.world.baseSpeed * s.steadySpeed;
  } else if (s.headStartTimer > 0) {
    s.headStartTimer = Math.max(0, s.headStartTimer - dt);
    s.speed = s.world.baseSpeed * 2.25;
    if (Math.random() > 0.35) {
      spawnParticle(
        s,
        s.dino.x + 12,
        s.groundY - s.dino.y - 18 - Math.random() * 14,
        -s.speed * 0.45,
        (Math.random() - 0.5) * 35,
        3.5,
        0.26,
        Math.random() > 0.5 ? '#38BDF8' : '#FDE047',
        'dust',
      );
    }
    if (s.headStartTimer === 0) {
      const cap = s.world.maxSpeed + (hasTurbo ? 160 : 0);
      const floor = hasTurbo ? s.world.baseSpeed * 1.5 : s.world.baseSpeed + 95;
      s.speed = Math.min(cap, floor);
    }
  } else {
    const effectiveMaxSpeed = s.world.maxSpeed + (nextTier >= 4 ? 70 : 0) + (hasTurbo ? 160 : 0);
    const speedRamp = (9 + nextTier * 1.8) * (hasHardcore ? 1.12 : 1.0);
    s.speed = Math.min(effectiveMaxSpeed, s.speed + speedRamp * dt);
  }

  const sandstormMult = s.activeHazardAlert === 'sandstorm' ? 1.12 : 1.0;
  const frenzySpeedMult = s.frenzyPhase === 'active' ? 1.1 : 1.0;
  const effectiveSpeed = s.speed * sandstormMult * frenzySpeedMult;

  if (effectiveSpeed > s.peakSpeed) {
    s.peakSpeed = effectiveSpeed;
  }
  return effectiveSpeed;
}

function updateRun(s: EngineState, dt: number) {
  s.runTimeSec += dt;
  updateTutorialPrompt(s);

  if (s.invulnerableTimer > 0) {
    s.invulnerableTimer = Math.max(0, s.invulnerableTimer - dt);
  }

  updateComboTimer(s, dt);

  const preScore = Math.floor(s.getCourseProgress());
  const nextTier =
    preScore >= 850 ? 5 : preScore >= 500 ? 4 : preScore >= 250 ? 3 : preScore >= 100 ? 2 : 1;

  const effectiveSpeed = updateSpeed(s, dt, nextTier);

  s.scrollSpeed = effectiveSpeed;
  s.scrollDist += effectiveSpeed * dt;
  s.distanceScore += (effectiveSpeed / 44) * dt;
  const currentIntScore = Math.floor(s.distanceScore);
  const courseProgress = Math.floor(s.getCourseProgress());

  updateFrenzy(s, dt, courseProgress);
  updateGhost(s, dt);
  updateRelay(s, currentIntScore);
  reportDifficulty(s, nextTier, effectiveSpeed);
  updateScore(s, dt, currentIntScore);
  updateGravity(s, dt, effectiveSpeed);
  updatePlayer(s, dt, effectiveSpeed);

  updateSceneryProps(s, dt, effectiveSpeed);
  updateAmbientParticles(s, dt, effectiveSpeed);
  updateParticles(s, dt);
  updateCallouts(s, dt);

  updateHazardSpawner(s, dt, courseProgress, effectiveSpeed);
  updateObstacleSpawner(s, dt, courseProgress, effectiveSpeed);

  const dinoBoxes = getDinoHitboxes(s);
  if (!updateObstacles(s, dt, effectiveSpeed, dinoBoxes)) return;
  if (!updateHazards(s, dt, effectiveSpeed, dinoBoxes)) return;
  updateCoins(s, dt, effectiveSpeed);
  updatePowerUps(s, dt, effectiveSpeed);
  updateSpecialEvents(s, dt, courseProgress, effectiveSpeed, dinoBoxes);
}
