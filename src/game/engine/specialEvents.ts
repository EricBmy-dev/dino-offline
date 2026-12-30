import { soundSynth } from '../audio';
import { Hitbox, SpecialEventKind } from '../types';
import { checkAnyCollision, shatterShield, triggerCollision } from './collisions';
import {
  BOSS_TELEGRAPH_DURATION,
  BOSS_TOTAL_PASSES,
  BOSS_WARNING_DURATION,
  EXIT_DISTANCE,
  SPECIAL_EVENT_STEP_SCORE,
  STARFALL_ACTIVE_DURATION,
  STARFALL_WARNING_DURATION,
} from './constants';
import { spawnCallout, spawnParticle } from './particles';
import { EngineState } from './state';

export function emitSpecialEventStatus(s: EngineState) {
  let ratio = 0;
  if (s.specialEventKind === 'starfall') {
    const denom =
      s.specialEventPhase === 'warning' ? STARFALL_WARNING_DURATION : STARFALL_ACTIVE_DURATION;
    ratio = denom > 0 ? Math.max(0, Math.min(1, s.specialEventTimer / denom)) : 0;
  } else if (s.specialEventKind === 'alpha-boss') {
    if (s.specialEventPhase === 'warning') {
      ratio = Math.max(0, Math.min(1, s.specialEventTimer / BOSS_WARNING_DURATION));
    } else if (s.specialEventPhase === 'active') {
      ratio =
        s.alphaBoss.phase === 'telegraph' && s.alphaBoss.maxTimer > 0
          ? Math.max(0, Math.min(1, s.alphaBoss.timer / s.alphaBoss.maxTimer))
          : 1;
    }
  }

  s.callbacks.onSpecialEventChange({
    kind: s.specialEventKind,
    phase: s.specialEventPhase,
    timerRatio: ratio,
    bossPass: s.alphaBoss.active ? s.alphaBoss.pass : 0,
    bossTotal: s.alphaBoss.totalPasses,
    bossLane: s.alphaBoss.active ? s.alphaBoss.lane : 'none',
  });
}

export function getBossSpeed(effectiveSpeed: number): number {
  return Math.max(effectiveSpeed * 1.55, 760);
}

export function startNextBossPass(s: EngineState, passNum: number) {
  const lane: 'high' | 'low' =
    passNum === 2
      ? s.alphaBoss.lane === 'high'
        ? 'low'
        : 'high'
      : s.rand('events') < 0.5
        ? 'high'
        : 'low';
  s.alphaBoss.active = true;
  s.alphaBoss.pass = passNum;
  s.alphaBoss.totalPasses = BOSS_TOTAL_PASSES;
  s.alphaBoss.lane = lane;
  s.alphaBoss.phase = 'telegraph';
  s.alphaBoss.x = s.width - 10;
  s.alphaBoss.y = lane === 'high' ? 34 : 8;
  s.alphaBoss.width = 82;
  s.alphaBoss.height = lane === 'high' ? 42 : 38;
  s.alphaBoss.timer = BOSS_TELEGRAPH_DURATION;
  s.alphaBoss.maxTimer = BOSS_TELEGRAPH_DURATION;
  s.alphaBoss.flapTimer = 0;
  s.alphaBoss.flapFrame = 0;
  s.alphaBoss.hitPlayerThisPass = false;
  soundSynth.playBossAlert();
  emitSpecialEventStatus(s);
}

export function updateSpecialEvents(
  s: EngineState,
  dt: number,
  courseProgress: number,
  effectiveSpeed: number,
  dinoBoxes: Hitbox[],
) {
  if (
    s.specialEventPhase === 'none' &&
    s.frenzyPhase === 'none' &&
    !s.gravityPortal &&
    courseProgress >= s.nextEventScore
  ) {
    const nextKind: SpecialEventKind = s.eventCycleIndex % 2 === 0 ? 'starfall' : 'alpha-boss';
    s.specialEventKind = nextKind;
    s.specialEventPhase = 'warning';

    if (nextKind === 'starfall') {
      s.specialEventTimer = STARFALL_WARNING_DURATION;
      soundSynth.playFrenzyWarning();
    } else {
      s.specialEventTimer = BOSS_WARNING_DURATION;
      s.nextObstacleDist = Math.max(s.nextObstacleDist, 420);
      soundSynth.playBossAlert();
    }
    emitSpecialEventStatus(s);
    return;
  }

  if (s.specialEventPhase === 'warning') {
    s.specialEventTimer -= dt;
    if (s.specialEventTimer <= 0) {
      s.specialEventPhase = 'active';
      s.flashAlpha = 0.22;
      if (s.specialEventKind === 'starfall') {
        s.specialEventTimer = STARFALL_ACTIVE_DURATION;
        s.starfallCoinTimer = 0.04;
        soundSynth.playBiomeShift();
      } else {
        s.specialEventTimer = 0;
        startNextBossPass(s, 1);
      }
    }
    emitSpecialEventStatus(s);
    return;
  }

  if (s.specialEventPhase !== 'active') return;

  if (s.specialEventKind === 'starfall') {
    s.specialEventTimer -= dt;
    s.starfallCoinTimer -= dt;
    if (s.starfallCoinTimer <= 0) {
      s.starfallCoinTimer = 0.22;
      const arcPhase = (STARFALL_ACTIVE_DURATION - s.specialEventTimer) * 2.4;
      const yPos = Math.round(54 + Math.sin(arcPhase) * 34);
      s.coins.push({
        id: s.coinIdCounter++,
        x: s.width + 24,
        y: yPos,
        radius: 9,
        collected: false,
        bobOffset: arcPhase,
      });
      if (s.rand('events') < 0.45) {
        s.coins.push({
          id: s.coinIdCounter++,
          x: s.width + 52,
          y: Math.max(20, Math.min(92, yPos + (yPos > 55 ? -28 : 28))),
          radius: 9,
          collected: false,
          bobOffset: arcPhase + 0.8,
        });
      }
      // Golden star particle shower
      spawnParticle(
        s,
        s.width * (0.25 + Math.random() * 0.75),
        14,
        -effectiveSpeed * 0.55,
        170 + Math.random() * 90,
        3.5,
        0.95,
        Math.random() > 0.4 ? '#FDE047' : '#F59E0B',
        'ambient',
        3,
      );
    }

    if (s.specialEventTimer <= 0) {
      s.specialEventKind = 'none';
      s.specialEventPhase = 'none';
      s.specialEventTimer = 0;
      s.eventsCleared += 1;
      s.distanceScore += 100;
      s.nextEventScore = Math.max(
        s.nextEventScore + SPECIAL_EVENT_STEP_SCORE,
        (Math.floor(s.getCourseProgress() / SPECIAL_EVENT_STEP_SCORE) + 1) *
          SPECIAL_EVENT_STEP_SCORE,
      );
      s.eventCycleIndex += 1;
      spawnCallout(
        s,
        `${s.labels.starfallClear} +100`,
        s.dino.x + 36,
        s.groundY - s.dino.y - 72,
        '#FDE047',
      );
      soundSynth.playFrenzyClear();
      for (let p = 0; p < 12; p++) {
        const ang = (Math.PI * 2 * p) / 12;
        spawnParticle(
          s,
          s.dino.x + 22,
          s.groundY - s.dino.y - 24,
          Math.cos(ang) * 140,
          Math.sin(ang) * 140 - 30,
          4,
          0.44,
          p % 2 === 0 ? '#FDE047' : '#F59E0B',
          'burst',
        );
      }
    }
    emitSpecialEventStatus(s);
  } else if (s.specialEventKind === 'alpha-boss' && s.alphaBoss.active) {
    if (s.alphaBoss.phase === 'telegraph') {
      s.alphaBoss.x = s.width - 10;
      s.alphaBoss.timer -= dt;
      if (s.alphaBoss.timer <= 0) {
        s.alphaBoss.phase = 'swoop';
        s.alphaBoss.x = s.width + 24;
      }
      emitSpecialEventStatus(s);
      return;
    }

    // Swoop pass
    s.alphaBoss.flapTimer += dt;
    if (s.alphaBoss.flapTimer >= 0.1) {
      s.alphaBoss.flapTimer = 0;
      s.alphaBoss.flapFrame = s.alphaBoss.flapFrame === 0 ? 1 : 0;
    }

    const bossSpeed = getBossSpeed(effectiveSpeed);
    s.alphaBoss.x -= bossSpeed * dt;

    if (Math.random() > 0.35) {
      spawnParticle(
        s,
        s.alphaBoss.x + s.alphaBoss.width,
        s.groundY - s.alphaBoss.y - s.alphaBoss.height * 0.5,
        -bossSpeed * 0.25,
        (Math.random() - 0.5) * 45,
        3.5,
        0.26,
        Math.random() > 0.5 ? '#EF4444' : '#FACC15',
        'dust',
      );
    }

    const bossBox: Hitbox = {
      x: s.alphaBoss.x + 8,
      y: s.groundY - s.alphaBoss.y - s.alphaBoss.height + 6,
      w: Math.max(16, s.alphaBoss.width - 18),
      h: Math.max(14, s.alphaBoss.height - 10),
    };

    if (
      !s.alphaBoss.hitPlayerThisPass &&
      s.invulnerableTimer <= 0 &&
      checkAnyCollision(dinoBoxes, bossBox)
    ) {
      s.alphaBoss.hitPlayerThisPass = true;
      if (s.shieldActive) {
        shatterShield(
          s,
          s.alphaBoss.x + s.alphaBoss.width * 0.5,
          s.groundY - s.alphaBoss.y - s.alphaBoss.height * 0.5,
        );
      } else {
        triggerCollision(s);
        return;
      }
    }

    if (s.alphaBoss.x + s.alphaBoss.width < s.dino.x - EXIT_DISTANCE) {
      if (s.alphaBoss.pass < s.alphaBoss.totalPasses) {
        startNextBossPass(s, s.alphaBoss.pass + 1);
      } else {
        // Alpha Boss Defeated -> Award Coin Chest (+15 coins + 150 score)
        s.alphaBoss.active = false;
        s.specialEventKind = 'none';
        s.specialEventPhase = 'none';
        s.specialEventTimer = 0;
        s.bossesDefeated += 1;
        s.eventsCleared += 1;
        s.runCoins += 15;
        s.distanceScore += 150;
        s.callbacks.onRunCoinsChange(s.runCoins);
        s.nextObstacleDist = 360;
        s.nextEventScore = Math.max(
          s.nextEventScore + SPECIAL_EVENT_STEP_SCORE,
          (Math.floor(s.getCourseProgress() / SPECIAL_EVENT_STEP_SCORE) + 1) *
            SPECIAL_EVENT_STEP_SCORE,
        );
        s.eventCycleIndex += 1;
        spawnCallout(
          s,
          s.labels.alphaDefeated,
          s.dino.x + 40,
          s.groundY - s.dino.y - 74,
          '#FDE047',
        );
        soundSynth.playChestReward();
        for (let p = 0; p < 18; p++) {
          const ang = (Math.PI * 2 * p) / 18;
          spawnParticle(
            s,
            s.dino.x + 24,
            s.groundY - s.dino.y - 26,
            Math.cos(ang) * 180,
            Math.sin(ang) * 180 - 50,
            4.5,
            0.52,
            p % 3 === 0 ? '#FDE047' : p % 3 === 1 ? '#F59E0B' : '#EF4444',
            'burst',
          );
        }
        emitSpecialEventStatus(s);
      }
    }
  }
}
