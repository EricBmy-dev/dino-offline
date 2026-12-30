import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomizeModal } from './components/CustomizeModal';
import { GameHud } from './components/GameHud';
import { LobbyOverlay } from './components/LobbyOverlay';
import { GameOverModal, PauseModal } from './components/ModalOverlays';
import { ModifiersModal } from './components/ModifiersModal';
import { ProfileModal } from './components/ProfileModal';
import { QuestsModal } from './components/QuestsModal';
import { SettingsModal, SettingsPatch } from './components/SettingsModal';
import { soundSynth } from './game/audio';
import { DinoEngine, EngineLocalizedLabels } from './game/engine';
import { haptics } from './game/haptics';
import { createHudStore } from './game/hud';
import { getTranslations } from './game/i18n';
import { music } from './game/music';
import { getNextGoals } from './game/nextGoals';
import {
  applyRun,
  getRecord,
  getStartWorld,
  ProgressPatch,
  rollDailyChallenge,
  RunOutcome,
} from './game/progress';
import { countReadyRewards, ensureCurrentDailyState } from './game/quests';
import {
  buyGreedUpgrade,
  buyHeadStart,
  buyMagnetUpgrade,
  buyShield,
  claimRewards,
  pickHat,
  pickSkin,
  pickTrail,
  tintHat,
} from './game/shop';
import { createDefaultProgress } from './game/storage';
import { getDailyChallengeSeed, getDailyChallengeWorld, TITLE_MAP } from './game/titles';
import {
  GameMode,
  GameState,
  GhostSample,
  Language,
  RunModifierId,
  RunStats,
  SavedProgress,
  TitleId,
  WorldId,
} from './game/types';
import { WORLD_MAP, WORLDS } from './game/worlds';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { useMusic } from './hooks/useMusic';
import { useProgress } from './hooks/useProgress';

type ModalName = 'customize' | 'quests' | 'profile' | 'modifiers' | 'settings';

function buildEngineLabels(lang: Language): EngineLocalizedLabels {
  const t = getTranslations(lang);
  return {
    worldNames: Object.fromEntries(
      WORLDS.map((world) => [world.id, t.worlds[world.id].name])
    ) as Record<WorldId, string>,
    nearMiss: t.hud.nearMissPopup,
    overtake: t.hud.overtakePopup,
    ghost: t.hud.ghostTag,
    frenzyCleared: t.hud.frenzyClearedPopup,
    starfallClear: t.hud.starfallPopup,
    alphaDefeated: t.hud.alphaDefeatedPopup,
    alphaDuck: t.hud.alphaBossDuck,
    alphaJump: t.hud.alphaBossJump,
  };
}

const MUSIC_PREVIEW_MS = 2500;

function applySettings({ muted, musicVolume, effectsVolume, vibrationOn }: SavedProgress) {
  soundSynth.setMuted(muted);
  soundSynth.setVolume(effectsVolume);
  music.setVolume(musicVolume);
  haptics.setEnabled(vibrationOn);
}

/** Gives the engine what it needs from the progress. Safe at any time, even during a run. */
function syncEngineSettings(engine: DinoEngine, progress: SavedProgress) {
  const { selectedSkin, selectedHat, selectedTrail, hatTints, dailyChallenge } = progress;
  const record = getRecord(progress);
  engine.setLocalizedLabels(buildEngineLabels(progress.language));
  engine.setCosmetics(selectedSkin, selectedHat, selectedTrail, hatTints?.[selectedHat] ?? null);
  engine.setUpgrades(progress.magnetLevel, progress.coinGreedLevel);
  engine.setHighScore(record.best);
  engine.setGhostRun(record.ghost);
  engine.setDailyChallenge(
    getDailyChallengeSeed(dailyChallenge.dateKey),
    getDailyChallengeWorld(dailyChallenge.dateKey)
  );
}

/** Puts the engine in the selected mode and world. */
function syncEngineWorld(engine: DinoEngine, progress: SavedProgress) {
  const record = getRecord(progress);
  engine.setWorld(WORLD_MAP[progress.selectedWorld], record.best);
  engine.setGameMode(progress.selectedMode, record.best, record.ghost);
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<DinoEngine | null>(null);
  const [hud] = useState(createHudStore);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const gameStateRef = useRef(gameState);
  const [openModal, setOpenModal] = useState<ModalName | null>(null);
  const [lastRun, setLastRun] = useState<{ stats: RunStats; outcome: RunOutcome } | null>(null);

  const changeGameState = useCallback((next: GameState) => {
    gameStateRef.current = next;
    setGameState(next);
  }, []);

  const { progress, progressRef, restorePendingRef, update, replace } = useProgress({
    onUpdate: (next) => {
      applySettings(next);
      if (engineRef.current) syncEngineSettings(engineRef.current, next);
    },
    onReplace: (next) => {
      applySettings(next);
      setActiveWorld(getStartWorld(next));
      if (engineRef.current) {
        syncEngineSettings(engineRef.current, next);
        syncEngineWorld(engineRef.current, next);
      }
    },
    canReplace: () => gameStateRef.current !== 'PLAYING' && gameStateRef.current !== 'PAUSED',
  });
  // The world of the current run: it changes on the way in relay mode
  const [activeWorld, setActiveWorld] = useState(() => getStartWorld(progress));

  const { language, muted, musicVolume, selectedMode, selectedModifiers, dailyChallenge } = progress;

  // A few seconds of music while its volume is being set
  const [previewingMusic, setPreviewingMusic] = useState(false);
  const previewTimerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(previewTimerRef.current), []);

  const musicPlaying = gameState === 'PLAYING' || previewingMusic;
  const musicWorldId = gameState === 'TITLE_MENU' ? getStartWorld(progress).id : activeWorld.id;
  useMusic(hud, musicWorldId, musicPlaying && musicVolume > 0 && !muted);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const onGameOverRef = useRef<(stats: RunStats, ghost: GhostSample[]) => void>(() => {});
  onGameOverRef.current = (stats, recordedGhost) => {
    gameOverTimestampRef.current = performance.now();
    const { patch, outcome } = applyRun(progressRef.current, stats, recordedGhost);
    update(patch);
    setLastRun({ stats: { ...stats, isNewBest: outcome.isNewBest }, outcome });
    changeGameState('GAME_OVER');
  };

  // One engine for the whole life of the page
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saved = progressRef.current;
    const record = getRecord(saved);

    applySettings(saved);
    const engine = new DinoEngine(
      canvas,
      WORLD_MAP[saved.selectedWorld],
      saved.selectedMode,
      record.best,
      saved.selectedSkin,
      saved.selectedHat,
      saved.selectedTrail,
      saved.magnetLevel,
      saved.coinGreedLevel,
      record.ghost,
      {
        ...hud.callbacks,
        onActiveWorldChange: setActiveWorld,
        onTutorialEnd: () => update({ tutorialDone: true }),
        onGameOver: (stats, ghost) => onGameOverRef.current(stats, ghost),
      }
    );
    syncEngineSettings(engine, saved);
    syncEngineWorld(engine, saved);
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      engine.stopLoop();
      engineRef.current = null;
    };
  }, [hud, progressRef, update]);

  /** Buys, equips or claims something, with the matching sound. Does nothing if not allowed. */
  const apply = (patch: ProgressPatch | null) => {
    if (!patch) return;
    if ('coins' in patch) soundSynth.playUnlock();
    else soundSynth.playSelect();
    update(patch);
  };

  const showModal = (modal: ModalName | null) => {
    soundSynth.playSelect();
    setOpenModal(modal);
  };

  const openQuests = () => {
    const { dailyState } = progressRef.current;
    const current = ensureCurrentDailyState(dailyState);
    if (current.dateKey !== dailyState.dateKey) update({ dailyState: current });
    showModal('quests');
  };

  const selectStart = (patch: ProgressPatch) => {
    apply({ ...rollDailyChallenge(progressRef.current), ...patch });
    if (engineRef.current) syncEngineWorld(engineRef.current, progressRef.current);
  };
  const selectMode = (mode: GameMode) => selectStart({ selectedMode: mode });
  const selectWorld = (worldId: WorldId) =>
    selectStart({ selectedMode: 'world', selectedWorld: worldId });

  const changeWorld = (step: 1 | -1) => {
    const index = WORLDS.findIndex((world) => world.id === progressRef.current.selectedWorld);
    selectWorld(WORLDS[(index + step + WORLDS.length) % WORLDS.length].id);
  };

  const startRun = () => {
    if (restorePendingRef.current) return;
    const rolled = rollDailyChallenge(progressRef.current);
    if (rolled) update(rolled);

    const {
      selectedModifiers: modifiers,
      shieldCharges,
      headStartCharges,
      tutorialDone,
    } = progressRef.current;
    // The daily challenge and the modifiers have their own rules: not the place to learn
    const withTutorial =
      !tutorialDone && progressRef.current.selectedMode !== 'daily' && modifiers.length === 0;
    const boostsAllowed = !withTutorial && !modifiers.includes('hardcore-zero-error');
    const useShield = boostsAllowed && shieldCharges > 0;
    const useHeadStart = boostsAllowed && headStartCharges > 0;
    if (useShield || useHeadStart) {
      update({
        shieldCharges: shieldCharges - (useShield ? 1 : 0),
        headStartCharges: headStartCharges - (useHeadStart ? 1 : 0),
      });
    }

    setOpenModal(null);
    setLastRun(null);
    changeGameState('PLAYING');
    engineRef.current?.startNewRun(useShield, useHeadStart, modifiers, withTutorial);
    soundSynth.playSelect();
  };

  const pause = () => {
    if (gameStateRef.current !== 'PLAYING') return;
    engineRef.current?.clearInputs();
    engineRef.current?.setGameState('PAUSED');
    changeGameState('PAUSED');
  };

  const resume = () => {
    if (gameStateRef.current !== 'PAUSED') return;
    engineRef.current?.setGameState('PLAYING');
    changeGameState('PLAYING');
  };

  const replayTutorial = () => {
    selectStart({ selectedMode: 'world', selectedModifiers: [], tutorialDone: false });
    startRun();
  };

  const returnToLobby = () => {
    setLastRun(null);
    changeGameState('TITLE_MENU');
    engineRef.current?.setGameState('TITLE_MENU');
    soundSynth.playSelect();
  };

  const toggleMute = () => {
    update({ muted: !muted });
    soundSynth.playSelect();
  };

  const changeSettings = (patch: SettingsPatch, preview?: 'music' | 'effects') => {
    update(patch);
    if (patch.vibrationOn) haptics.nearMiss();
    if (preview === 'music') {
      setPreviewingMusic(true);
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = window.setTimeout(
        () => setPreviewingMusic(false),
        MUSIC_PREVIEW_MS
      );
    } else if (preview === 'effects') {
      soundSynth.playCoin();
    } else {
      soundSynth.playSelect();
    }
  };

  const toggleLanguage = () => apply({ language: language === 'fr' ? 'en' : 'fr' });

  const toggleModifier = (id: RunModifierId) =>
    apply({
      selectedModifiers: selectedModifiers.includes(id)
        ? selectedModifiers.filter((modifier) => modifier !== id)
        : [...selectedModifiers, id],
    });

  const selectTitle = (titleId: TitleId) => {
    if (TITLE_MAP[titleId] && progress.unlockedTitles.includes(titleId)) {
      apply({ selectedTitle: titleId });
    }
  };

  const resetProgress = () => {
    const { effectsVolume, vibrationOn } = progress;
    replace({
      ...createDefaultProgress(),
      language,
      muted,
      musicVolume,
      effectsVolume,
      vibrationOn,
    });
    returnToLobby();
  };

  const { tabNavigationRef, gameOverTimestampRef } = useKeyboardControls({
    gameStateRef,
    engineRef,
    modalOpen: openModal !== null,
    onCloseModal: () => setOpenModal(null),
    onChangeWorld: changeWorld,
    onStartRun: startRun,
    onPause: pause,
    onResume: resume,
    onReturnLobby: returnToLobby,
  });

  // Give keyboard users their place back in the lobby when a modal closes
  const lastLobbyFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!openModal && tabNavigationRef.current && lastLobbyFocusRef.current?.isConnected) {
      lastLobbyFocusRef.current.focus();
    }
  }, [openModal, tabNavigationRef]);

  const record = getRecord(progress);
  const readyRewards = countReadyRewards(progress.dailyState, progress.achievements);
  const uiWorld = gameState === 'TITLE_MENU' ? getStartWorld(progress) : activeWorld;

  // The browser bar and the installed app's title bar follow the world
  const skyColor = uiWorld.palette.skyTop;
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', skyColor);
  }, [skyColor]);

  return (
    <main
      className="relative w-screen h-dvh overflow-hidden select-none"
      style={{ backgroundColor: uiWorld.palette.skyTop }}
    >
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={(e) => {
          if (gameState !== 'PLAYING' || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          engineRef.current?.handleJumpDown();
        }}
        onPointerUp={() => engineRef.current?.handleJumpUp()}
        onPointerCancel={() => engineRef.current?.handleJumpUp()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvasRef} className="block w-full h-full touch-none" />
      </div>

      {gameState === 'TITLE_MENU' && (
        <div
          inert={openModal !== null}
          onFocus={(e) => {
            lastLobbyFocusRef.current = e.target;
          }}
        >
          <LobbyOverlay
            progress={progress}
            selectedWorld={uiWorld}
            dailyWorld={getDailyChallengeWorld(dailyChallenge.dateKey)}
            hasGhost={record.ghost.length >= 2}
            readyRewards={readyRewards}
            onSelectMode={selectMode}
            onSelectWorld={selectWorld}
            onStartRun={startRun}
            onOpenModifiers={() => showModal('modifiers')}
            onOpenCustomize={() => showModal('customize')}
            onOpenQuests={openQuests}
            onOpenProfile={() => showModal('profile')}
            onOpenSettings={() => showModal('settings')}
            onToggleLanguage={toggleLanguage}
          />
        </div>
      )}

      {gameState === 'PLAYING' && (
        <GameHud
          hud={hud}
          language={language}
          mode={selectedMode}
          world={activeWorld}
          highScore={record.best}
          activeModifiers={selectedModifiers}
          muted={muted}
          onPause={pause}
          onToggleMute={toggleMute}
          onJumpStart={() => engineRef.current?.handleJumpDown()}
          onJumpEnd={() => engineRef.current?.handleJumpUp()}
          onDuckStart={() => engineRef.current?.handleDuckDown()}
          onDuckEnd={() => engineRef.current?.handleDuckUp()}
          onSkipTutorial={() => engineRef.current?.skipTutorial()}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseModal
          progress={progress}
          world={activeWorld}
          score={hud.get().score}
          onResume={resume}
          onRestart={startRun}
          onReturnLobby={returnToLobby}
          onToggleLanguage={toggleLanguage}
          onChangeSettings={changeSettings}
        />
      )}

      {gameState === 'GAME_OVER' && lastRun && !openModal && (
        <GameOverModal
          language={language}
          world={activeWorld}
          stats={lastRun.stats}
          outcome={lastRun.outcome}
          nextGoals={getNextGoals(progress, lastRun.stats)}
          highScore={record.best}
          totalCoins={progress.coins}
          readyRewards={readyRewards}
          onPlayAgain={startRun}
          onOpenCustomize={() => showModal('customize')}
          onOpenQuests={openQuests}
          onOpenProfile={() => showModal('profile')}
          onReturnLobby={returnToLobby}
        />
      )}

      {openModal === 'customize' && (
        <CustomizeModal
          progress={progress}
          world={uiWorld}
          onClose={() => showModal(null)}
          onSelectOrUnlockSkin={(id) => apply(pickSkin(progress, id))}
          onSelectOrUnlockHat={(id) => apply(pickHat(progress, id))}
          onSetHatTint={(id, tint) => apply(tintHat(progress, id, tint))}
          onSelectOrUnlockTrail={(id) => apply(pickTrail(progress, id))}
          onBuyMagnetUpgrade={() => apply(buyMagnetUpgrade(progress))}
          onBuyGreedUpgrade={() => apply(buyGreedUpgrade(progress))}
          onBuyShield={() => apply(buyShield(progress))}
          onBuyHeadStart={() => apply(buyHeadStart(progress))}
        />
      )}

      {openModal === 'quests' && (
        <QuestsModal
          progress={progress}
          world={uiWorld}
          onClose={() => showModal(null)}
          onClaimQuest={(questId) => apply(claimRewards(progress, { questId }))}
          onClaimAchievement={(achievementId) => apply(claimRewards(progress, { achievementId }))}
          onClaimAll={() => apply(claimRewards(progress))}
        />
      )}

      {openModal === 'profile' && (
        <ProfileModal
          progress={progress}
          world={uiWorld}
          dailyWorld={getDailyChallengeWorld(dailyChallenge.dateKey)}
          onUpdatePlayerName={(name) => apply({ playerName: name.trim().slice(0, 24) })}
          onSelectTitle={selectTitle}
          onImportSave={(imported) => {
            replace(imported);
            soundSynth.playUnlock();
          }}
          onResetProgress={resetProgress}
          onClose={() => showModal(null)}
        />
      )}

      {openModal === 'settings' && (
        <SettingsModal
          progress={progress}
          world={uiWorld}
          onChange={changeSettings}
          onReplayTutorial={replayTutorial}
          onClose={() => showModal(null)}
        />
      )}

      {openModal === 'modifiers' && (
        <ModifiersModal
          language={language}
          world={uiWorld}
          selectedModifiers={selectedModifiers}
          onToggleModifier={toggleModifier}
          onClearModifiers={() => apply({ selectedModifiers: [] })}
          onClose={() => showModal(null)}
        />
      )}
    </main>
  );
}
