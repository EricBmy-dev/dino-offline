import { useSyncExternalStore } from 'react';
import { EngineCallbacks } from './engine';
import { FrenzyPhase, HazardAlertKind, SpecialEventStatus, TimedPowerUp, TutorialPrompt } from './types';

/** What changes all the time during a run. Kept out of React state so that App stays still. */
export interface HudState {
  score: number;
  milestoneActive: boolean;
  runCoins: number;
  difficultyTier: number;
  speedMultiplier: number;
  shieldActive: boolean;
  combo: number;
  comboTimerRatio: number;
  hazardAlert: HazardAlertKind;
  frenzyPhase: FrenzyPhase;
  frenzyTimerRatio: number;
  frenzyWaveCount: number;
  specialEvent: SpecialEventStatus;
  powerUp: 'none' | TimedPowerUp;
  powerUpTimerRatio: number;
  tutorial: TutorialPrompt;
}

export type HudStore = ReturnType<typeof createHudStore>;

export function createHudStore() {
  let state: HudState = {
    score: 0,
    milestoneActive: false,
    runCoins: 0,
    difficultyTier: 1,
    speedMultiplier: 1,
    shieldActive: false,
    combo: 0,
    comboTimerRatio: 0,
    hazardAlert: 'none',
    frenzyPhase: 'none',
    frenzyTimerRatio: 0,
    frenzyWaveCount: 0,
    specialEvent: {
      kind: 'none',
      phase: 'none',
      timerRatio: 0,
      bossPass: 0,
      bossTotal: 3,
      bossLane: 'none',
    },
    powerUp: 'none',
    powerUpTimerRatio: 0,
    tutorial: 'none',
  };
  const listeners = new Set<() => void>();
  const set = (patch: Partial<HudState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  // The engine sends everything again at the start of each run: no reset needed here
  const callbacks: Omit<
    EngineCallbacks,
    'onActiveWorldChange' | 'onTutorialEnd' | 'onGameOver'
  > = {
    onScoreChange: (score, milestoneActive) => set({ score, milestoneActive }),
    onRunCoinsChange: (runCoins) => set({ runCoins }),
    onDifficultyChange: (difficultyTier, speedMultiplier) =>
      set({ difficultyTier, speedMultiplier }),
    onShieldChange: (shieldActive) => set({ shieldActive }),
    onComboChange: (combo, _nearMissCount, comboTimerRatio) => set({ combo, comboTimerRatio }),
    onHazardChange: (hazardAlert) => set({ hazardAlert }),
    onFrenzyChange: (frenzyPhase, frenzyTimerRatio, frenzyWaveCount) =>
      set({ frenzyPhase, frenzyTimerRatio, frenzyWaveCount }),
    onSpecialEventChange: (specialEvent) => set({ specialEvent }),
    onPowerUpChange: (powerUp, powerUpTimerRatio) => set({ powerUp, powerUpTimerRatio }),
    onTutorialChange: (tutorial) => set({ tutorial }),
  };

  return {
    callbacks,
    get: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Re-renders the component only when the selected value changes. Select a plain value. */
export function useHud<T extends string | number | boolean>(
  hud: HudStore,
  select: (state: HudState) => T
): T {
  return useSyncExternalStore(hud.subscribe, () => select(hud.get()));
}
