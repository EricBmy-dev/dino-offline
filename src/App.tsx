import { useCallback, useEffect, useRef, useState } from 'react';
import { ChallengeModal } from './components/ChallengeModal';
import { CustomizeModal } from './components/CustomizeModal';
import { GameHud } from './components/GameHud';
import { LobbyOverlay } from './components/LobbyOverlay';
import { GameOverModal, PauseModal } from './components/ModalOverlays';
import { ModifiersModal } from './components/ModifiersModal';
import { PracticeModal } from './components/PracticeModal';
import { ProfileModal } from './components/ProfileModal';
import { QuestsModal } from './components/QuestsModal';
import { SettingsModal, SettingsPatch } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { soundSynth } from './game/audio';
import {
  Boosts,
  Challenge,
  createChallenge,
  isChallengeHash,
  parseChallengeHash,
} from './game/challenge';
import { DinoEngine, EngineLocalizedLabels } from './game/engine';
import { haptics } from './game/haptics';
import { createHudStore } from './game/hud';
import { getTranslations } from './game/i18n';
import { music } from './game/music';
import { getNextGoals } from './game/nextGoals';
import {
  applyChallengeRun,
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
import { getCourse, Session } from './game/session';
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
import { useGamepadControls } from './hooks/useGamepadControls';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { useMusic } from './hooks/useMusic';
import { useProgress } from './hooks/useProgress';

type ModalName =
  | 'customize'
  | 'quests'
  | 'profile'
  | 'modifiers'
  | 'settings'
  | 'practice'
  | 'share';

interface LastRun {
  stats: RunStats;
  outcome: RunOutcome;
  boosts: Boosts;
}

/** What the address of the page asks for. `challenge` is null when the link is not valid. */
function readChallengeLink(): { challenge: Challenge | null } | null {
  const { hash } = window.location;
  return isChallengeHash(hash) ? { challenge: parseChallengeHash(hash) } : null;
}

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
    powerUps: t.hud.powerUpPopups,
    spareShield: t.hud.spareShield,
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
function syncEngineSettings(
  engine: DinoEngine,
  progress: SavedProgress,
  session: Session | null = null
) {
  const { selectedSkin, selectedHat, selectedTrail, hatTints, dailyChallenge } = progress;
  // Outside the modes of the lobby, neither record nor ghost
  const record = session
    ? { best: session.kind === 'challenge' ? session.challenge.score : 0, ghost: [] }
    : getRecord(progress);
  engine.setAccessibility(progress.highContrast, progress.reducedEffects);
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
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const boostsRef = useRef<Boosts>({ shield: false, headStart: false });

  // Training or challenge in progress, null for the modes of the lobby
  const [session, setSession] = useState<Session | null>(null);
  const sessionRef = useRef(session);
  const changeSession = (next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  };

  // A challenge link, until it is taken up or closed
  const [challengeLink, setChallengeLink] = useState(readChallengeLink);
  useEffect(() => {
    const onHashChange = () => {
      const link = readChallengeLink();
      if (link) setChallengeLink(link);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const closeChallengeLink = () => {
    setChallengeLink(null);
    history.replaceState(null, '', window.location.pathname + window.location.search);
  };

  const changeGameState = useCallback((next: GameState) => {
    gameStateRef.current = next;
    setGameState(next);
  }, []);

  const { progress, progressRef, restorePendingRef, update, replace } = useProgress({
    onUpdate: (next) => {
      applySettings(next);
      if (engineRef.current) syncEngineSettings(engineRef.current, next, sessionRef.current);
    },
    onReplace: (next) => {
      applySettings(next);
      setActiveWorld(getStartWorld(next));
      if (engineRef.current) {
        syncEngineSettings(engineRef.current, next, sessionRef.current);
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
    const current = sessionRef.current;
    if (current?.kind === 'practice') {
      // The next try follows at once, and nothing is saved
      launch();
      return;
    }
    gameOverTimestampRef.current = performance.now();
    const { patch, outcome } = current
      ? applyChallengeRun(progressRef.current, stats)
      : applyRun(progressRef.current, stats, recordedGhost);
    update(patch);
    setLastRun({
      stats: { ...stats, isNewBest: outcome.isNewBest },
      outcome,
      boosts: boostsRef.current,
    });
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

  /** Gives the engine a new run, in the current session. */
  const launch = (modifiers: RunModifierId[] = [], withTutorial = false) => {
    const { shield, headStart } = boostsRef.current;
    const course = sessionRef.current && getCourse(sessionRef.current);
    engineRef.current?.startNewRun(shield, headStart, modifiers, withTutorial, course);
  };

  /** Starts a run, or again the same kind of run from the pause and the end screen. */
  const startRun = (nextSession = sessionRef.current) => {
    if (restorePendingRef.current) return;
    const rolled = rollDailyChallenge(progressRef.current);
    if (rolled) update(rolled);
    changeSession(nextSession);

    const { shieldCharges, headStartCharges, tutorialDone, selectedMode: mode } = progressRef.current;
    const challenge = nextSession?.kind === 'challenge' ? nextSession.challenge : null;
    const modifiers = nextSession
      ? (challenge?.modifiers ?? [])
      : progressRef.current.selectedModifiers;
    // The daily challenge and the modifiers have their own rules: not the place to learn
    const withTutorial =
      !tutorialDone &&
      modifiers.length === 0 &&
      (nextSession ? challenge !== null : mode !== 'daily');
    if (nextSession) {
      // The same help as the sender, without using up the player's own
      boostsRef.current = {
        shield: challenge?.shield ?? false,
        headStart: challenge?.headStart ?? false,
      };
    } else {
      const boostsAllowed = !withTutorial && !modifiers.includes('hardcore-zero-error');
      const shield = boostsAllowed && shieldCharges > 0;
      const headStart = boostsAllowed && headStartCharges > 0;
      boostsRef.current = { shield, headStart };
      if (shield || headStart) {
        update({
          shieldCharges: shieldCharges - (shield ? 1 : 0),
          headStartCharges: headStartCharges - (headStart ? 1 : 0),
        });
      }
    }

    setOpenModal(null);
    setLastRun(null);
    changeGameState('PLAYING');
    if (engineRef.current) {
      syncEngineSettings(engineRef.current, progressRef.current, nextSession);
    }
    launch(modifiers, withTutorial);
    soundSynth.playSelect();
  };

  const takeUpChallenge = (challenge: Challenge) => {
    if (restorePendingRef.current) return;
    closeChallengeLink();
    startRun({ kind: 'challenge', challenge });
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
    if (sessionRef.current) {
      changeSession(null);
      if (engineRef.current) {
        syncEngineSettings(engineRef.current, progressRef.current);
        syncEngineWorld(engineRef.current, progressRef.current);
      }
    }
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
    const { effectsVolume, vibrationOn, highContrast, reducedEffects } = progress;
    replace({
      ...createDefaultProgress(),
      language,
      muted,
      musicVolume,
      effectsVolume,
      vibrationOn,
      highContrast,
      reducedEffects,
    });
    returnToLobby();
  };

  // Only in the lobby: a link opened during a run waits for its end
  const shownLink = gameState === 'TITLE_MENU' && !openModal ? challengeLink : null;
  const controls = {
    gameStateRef,
    engineRef,
    modalOpen: openModal !== null || shownLink !== null,
    onCloseModal: () => (shownLink ? closeChallengeLink() : setOpenModal(null)),
    onChangeWorld: changeWorld,
    onStartRun: () => startRun(),
    onPause: pause,
    onResume: resume,
    onReturnLobby: returnToLobby,
  };
  const { tabNavigationRef, gameOverTimestampRef } = useKeyboardControls(controls);
  useGamepadControls({ ...controls, gameOverTimestampRef });

  // Give keyboard users their place back in the lobby when a modal closes
  const lastLobbyFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!openModal && tabNavigationRef.current && lastLobbyFocusRef.current?.isConnected) {
      lastLobbyFocusRef.current.focus();
    }
  }, [openModal, tabNavigationRef]);

  const translations = getTranslations(language);
  const record = getRecord(progress);
  const sessionChallenge = session?.kind === 'challenge' ? session.challenge : null;
  const readyRewards = countReadyRewards(progress.dailyState, progress.achievements);
  const uiWorld = gameState === 'TITLE_MENU' ? getStartWorld(progress) : activeWorld;

  // The browser bar and the installed app's title bar follow the world
  const skyColor = uiWorld.palette.skyTop;
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', skyColor);
  }, [skyColor]);

  return (
    <main
      className={`relative w-screen h-dvh overflow-hidden select-none ${
        progress.reducedEffects ? 'reduced-effects' : ''
      }`}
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
          inert={controls.modalOpen}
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
            onStartRun={() => startRun()}
            onOpenModifiers={() => showModal('modifiers')}
            onOpenPractice={() => showModal('practice')}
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
          mode={session ? 'world' : selectedMode}
          tag={
            session &&
            (sessionChallenge ? translations.hud.challengeTag : translations.hud.practiceTag)
          }
          target={sessionChallenge?.score}
          world={activeWorld}
          highScore={session ? (sessionChallenge?.score ?? 0) : record.best}
          activeModifiers={session ? (sessionChallenge?.modifiers ?? []) : selectedModifiers}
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
          onRestart={() => startRun()}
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
          nextGoals={sessionChallenge ? [] : getNextGoals(progress, lastRun.stats)}
          challenge={sessionChallenge}
          highScore={sessionChallenge?.score ?? record.best}
          totalCoins={progress.coins}
          readyRewards={readyRewards}
          onPlayAgain={() => startRun()}
          onOpenCustomize={() => showModal('customize')}
          onOpenQuests={openQuests}
          onOpenProfile={() => showModal('profile')}
          onOpenShare={() => showModal('share')}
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

      {openModal === 'practice' && (
        <PracticeModal
          language={language}
          world={uiWorld}
          onStart={(worldId, level) => startRun({ kind: 'practice', worldId, level })}
          onClose={() => showModal(null)}
        />
      )}

      {openModal === 'share' && lastRun && (
        <ShareModal
          progress={progress}
          world={activeWorld}
          stats={lastRun.stats}
          challenge={createChallenge(lastRun.stats, lastRun.boosts, progress.playerName)}
          onClose={() => showModal(null)}
        />
      )}

      {shownLink && (
        <ChallengeModal
          language={language}
          world={uiWorld}
          challenge={shownLink.challenge}
          onAccept={() => shownLink.challenge && takeUpChallenge(shownLink.challenge)}
          onClose={closeChallengeLink}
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
