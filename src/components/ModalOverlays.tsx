import {
  Award,
  Flame,
  Globe,
  Languages,
  Play,
  RotateCcw,
  Share2,
  ShoppingBag,
  Star,
  Target,
  User,
} from 'lucide-react';
import { getTranslations } from '../game/i18n';
import { NextGoal } from '../game/nextGoals';
import { RunOutcome } from '../game/progress';
import { computeModifierBonusPct } from '../game/modifiers';
import { Challenge } from '../game/challenge';
import { Language, RunStats, SavedProgress, WorldConfig } from '../game/types';
import { CoinIcon } from './CustomizeModal';
import { SettingsControls, SettingsPatch } from './SettingsModal';

interface PauseModalProps {
  progress: SavedProgress;
  world: WorldConfig;
  score: number;
  onResume: () => void;
  onRestart: () => void;
  onReturnLobby: () => void;
  onToggleLanguage: () => void;
  onChangeSettings: (patch: SettingsPatch, preview?: 'music' | 'effects') => void;
}

export function PauseModal({
  progress,
  world,
  score,
  onResume,
  onRestart,
  onReturnLobby,
  onToggleLanguage,
  onChangeSettings,
}: PauseModalProps) {
  const { language } = progress;
  const p = world.palette;
  const t = getTranslations(language);
  const worldName = t.worlds[world.id].name;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-4 bg-black/35">
      <div
        className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-xl border p-5 sm:p-6 shadow-xl"
        style={{
          backgroundColor: p.uiSurface,
          borderColor: p.uiSurfaceBorder,
          color: p.uiText,
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
      >
        <div className="text-center">
          <h2 id="pause-title" className="font-display text-xl tracking-tight">
            {t.pause.title}
          </h2>
          <p className="mt-1.5 text-xs font-mono tabular-nums" style={{ color: p.uiMuted }}>
            {worldName} · {t.pause.score} {String(score).padStart(5, '0')}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: p.uiAccent,
              color: p.uiAccentText,
            }}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.pause.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border font-medium text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            style={{
              borderColor: p.uiSurfaceBorder,
              color: p.uiText,
            }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.pause.restart}</span>
          </button>

          <SettingsControls progress={progress} world={world} onChange={onChangeSettings} />

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onReturnLobby}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border font-medium text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiMuted,
              }}
            >
              <Globe className="w-4 h-4" />
              <span>{t.pause.lobby}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={t.switchAria}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border font-mono font-semibold text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <Languages className="w-4 h-4" style={{ color: p.uiAccent }} />
              <span>{t.switchLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Stars won and daily streak, paid on top of the coins of the run. */
function RunRewards({
  outcome,
  world,
  language,
}: {
  outcome: RunOutcome;
  world: WorldConfig;
  language: Language;
}) {
  const { starsWon, starCoins, streak } = outcome;
  if (starsWon.length === 0 && !streak) return null;
  const p = world.palette;
  const t = getTranslations(language);
  return (
    <div className="mt-3 flex flex-col gap-1.5 text-xs font-semibold" style={{ color: p.uiText }}>
      {starsWon.length > 0 && (
        <p className="flex items-center gap-2">
          <Star className="w-4 h-4 shrink-0" fill="#EAB308" stroke="#EAB308" />
          <span>{t.gameOver.starsWon(starsWon.length, starCoins)}</span>
        </p>
      )}
      {streak && (
        <p className="flex items-center gap-2">
          <Flame className="w-4 h-4 shrink-0" style={{ color: '#F59E0B' }} />
          <span>{t.gameOver.streakReward(streak.day, streak.reward)}</span>
        </p>
      )}
    </div>
  );
}

/** What is within reach, to give a reason to play again. */
function NextGoals({
  goals,
  world,
  language,
}: {
  goals: NextGoal[];
  world: WorldConfig;
  language: Language;
}) {
  if (goals.length === 0) return null;
  const p = world.palette;
  const t = getTranslations(language);
  const describe = (goal: NextGoal): string => {
    switch (goal.kind) {
      case 'record':
        return t.gameOver.recordGoal(goal.missing);
      case 'star':
        return t.gameOver.starGoal(goal.missing);
      case 'quest': {
        const { quest } = goal;
        const worldName = quest.targetWorldId && t.worlds[quest.targetWorldId].name;
        return `${t.questDesc(quest, worldName)} (${quest.progress}/${quest.target})`;
      }
      case 'achievement':
        return `${t.achievements[goal.id].description} (${goal.value}/${goal.target})`;
    }
  };

  return (
    <div className="mt-3 text-xs" style={{ color: p.uiText }}>
      <p className="flex items-center gap-2 font-semibold">
        <Target className="w-4 h-4 shrink-0" style={{ color: p.uiAccent }} />
        <span>{t.gameOver.nextGoals}</span>
      </p>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {goals.map((goal) => (
          <li key={describe(goal)}>
            <span>{describe(goal)}</span>
            <span
              className="mt-1 block h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: p.uiSurfaceBorder }}
              aria-hidden="true"
            >
              <span
                className="block h-full"
                style={{ width: `${Math.floor(goal.ratio * 100)}%`, backgroundColor: p.uiAccent }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChallengeResult({
  challenge,
  score,
  world,
  language,
}: {
  challenge: Challenge;
  score: number;
  world: WorldConfig;
  language: Language;
}) {
  const p = world.palette;
  const { challenge: text } = getTranslations(language);
  const won = score > challenge.score;
  return (
    <div
      className="mt-4 rounded-lg border px-3 py-2.5 text-center text-sm font-semibold break-words"
      style={{ borderColor: won ? p.uiAccent : p.uiSurfaceBorder }}
    >
      <p style={{ color: won ? p.uiAccent : p.uiText }}>
        {won
          ? text.won(challenge.name)
          : text.lost(challenge.score - score + 1, challenge.name)}
      </p>
      <p className="mt-0.5 text-xs font-normal" style={{ color: p.uiMuted }}>
        {text.notRanked}
      </p>
    </div>
  );
}

interface GameOverModalProps {
  language: Language;
  world: WorldConfig;
  stats: RunStats;
  outcome: RunOutcome;
  nextGoals: NextGoal[];
  /** The one that was just taken up, if any */
  challenge: Challenge | null;
  highScore: number;
  totalCoins: number;
  readyRewards: number;
  onPlayAgain: () => void;
  onOpenCustomize: () => void;
  onOpenQuests: () => void;
  onOpenProfile: () => void;
  onOpenShare: () => void;
  onReturnLobby: () => void;
}

export function GameOverModal({
  language,
  world,
  stats,
  outcome,
  nextGoals,
  challenge,
  highScore,
  totalCoins,
  readyRewards,
  onPlayAgain,
  onOpenCustomize,
  onOpenQuests,
  onOpenProfile,
  onOpenShare,
  onReturnLobby,
}: GameOverModalProps) {
  const p = world.palette;
  const t = getTranslations(language);
  const worldName = t.worlds[world.id].name;
  const modBonusPct = computeModifierBonusPct(stats.modifiers ?? []);
  // The three parts always add up to the total
  const bonusCoins = stats.coinsCollected - stats.trackCoins + stats.distanceBonusCoins;
  const modifierCoins = stats.totalCoinsEarned - stats.trackCoins - bonusCoins;
  const starfallsCleared = Math.max(0, (stats.eventsCleared ?? 0) - (stats.bossesDefeated ?? 0));

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-4 bg-black/35">
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-xl border p-5 sm:p-7 shadow-xl"
        style={{
          backgroundColor: p.uiSurface,
          borderColor: p.uiSurfaceBorder,
          color: p.uiText,
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
      >
        <div className="text-center">
          <h2 id="gameover-title" className="font-display text-xl sm:text-2xl tracking-tight">
            {t.gameOver.title}
          </h2>
          <p className="mt-1.5 text-xs font-medium leading-relaxed flex flex-wrap items-center justify-center gap-x-1" style={{ color: p.uiMuted }}>
            <span>
              {stats.mode === 'relay'
                ? `${t.gameOver.relayLabel} · ${worldName}`
                : stats.mode === 'daily'
                ? `${t.gameOver.dailyLabel} · ${worldName}`
                : worldName}
            </span>
            {stats.isNewBest && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold" style={{ color: p.uiAccent }}>
                  {t.gameOver.newBest}
                </span>
              </>
            )}
            {stats.nearMissCount > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums" style={{ color: '#F59E0B' }}>
                  {t.gameOver.nearMisses(stats.nearMissCount, stats.maxCombo)}
                </span>
              </>
            )}
            {stats.frenziesCleared > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums" style={{ color: '#F59E0B' }}>
                  {t.gameOver.frenziesCleared(stats.frenziesCleared)}
                </span>
              </>
            )}
            {starfallsCleared > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums" style={{ color: '#EAB308' }}>
                  {t.gameOver.eventsCleared(starfallsCleared)}
                </span>
              </>
            )}
            {stats.bossesDefeated > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums" style={{ color: '#EF4444' }}>
                  {t.gameOver.bossesDefeated(stats.bossesDefeated)}
                </span>
              </>
            )}
            {modBonusPct > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-semibold tabular-nums" style={{ color: p.uiAccent }}>
                  {t.gameOver.modifierBonus(modBonusPct)}
                </span>
              </>
            )}
            {stats.beatGhost && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold" style={{ color: '#0EA5E9' }}>
                  {t.gameOver.ghostBeaten}
                </span>
              </>
            )}
          </p>
        </div>

        {challenge && (
          <ChallengeResult
            challenge={challenge}
            score={stats.score}
            world={world}
            language={language}
          />
        )}

        {/* Clean Tabular Summary Row */}
        <div
          className="mt-4 sm:mt-5 grid grid-cols-4 gap-1.5 sm:gap-2 py-3 sm:py-4 border-y text-center"
          style={{ borderColor: p.uiSurfaceBorder }}
        >
          <div>
            <div className="text-[11px] sm:text-xs truncate" style={{ color: p.uiMuted }}>
              {t.gameOver.score}
            </div>
            <div className="mt-1 font-mono font-bold text-sm sm:text-lg tabular-nums">
              {String(stats.score).padStart(5, '0')}
            </div>
          </div>
          <div>
            <div className="text-[11px] sm:text-xs truncate" style={{ color: p.uiMuted }}>
              {challenge ? t.challenge.toBeat : t.gameOver.best}
            </div>
            <div className="mt-1 font-mono font-bold text-sm sm:text-lg tabular-nums">
              {String(highScore).padStart(5, '0')}
            </div>
          </div>
          <div>
            <div className="text-[11px] sm:text-xs truncate" style={{ color: p.uiMuted }}>
              {t.gameOver.cleared}
            </div>
            <div className="mt-1 font-mono font-bold text-sm sm:text-lg tabular-nums">
              {stats.obstaclesCleared}
            </div>
          </div>
          <div>
            <div className="text-[11px] sm:text-xs truncate" style={{ color: p.uiMuted }}>
              {t.gameOver.peak}
            </div>
            <div className="mt-1 font-mono font-bold text-sm sm:text-lg tabular-nums">
              {stats.peakMultiplier.toFixed(1)}x
            </div>
          </div>
        </div>

        {/* Coins Earned Summary */}
        <div
          className="py-3 border-b flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-mono tabular-nums"
          style={{ borderColor: p.uiSurfaceBorder }}
        >
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: p.uiText }}>
            <CoinIcon size={15} />
            <span>{t.gameOver.earned(stats.totalCoinsEarned)}</span>
            <span className="font-sans font-normal" style={{ color: p.uiMuted }}>
              {t.gameOver.breakdown(stats.trackCoins, bonusCoins, modifierCoins)}
            </span>
          </span>
          <span style={{ color: p.uiMuted }}>
            {t.gameOver.balance} {totalCoins}
          </span>
        </div>

        <RunRewards outcome={outcome} world={world} language={language} />
        <NextGoals goals={nextGoals} world={world} language={language} />

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: p.uiAccent,
              color: p.uiAccentText,
            }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.gameOver.playAgain}</span>
          </button>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenQuests}
              className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-lg border font-medium text-[11px] sm:text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: readyRewards > 0 ? p.uiAccent : p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <Award className="w-3.5 h-3.5 shrink-0" style={{ color: p.uiAccent }} />
              <span className="truncate">
                {readyRewards > 0 ? `${t.gameOver.quests} (${readyRewards})` : t.gameOver.quests}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCustomize}
              className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-lg border font-medium text-[11px] sm:text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" style={{ color: p.uiAccent }} />
              <span className="truncate">{t.gameOver.shop}</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 rounded-lg border font-medium text-[11px] sm:text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <User className="w-3.5 h-3.5 shrink-0" style={{ color: p.uiAccent }} />
              <span className="truncate">{t.gameOver.profile}</span>
            </button>
          </div>

          <div className="grid grid-cols-[auto_1fr] sm:grid-cols-2 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenShare}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border font-medium text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" style={{ color: p.uiAccent }} />
              <span>{t.gameOver.share}</span>
            </button>

            <button
              type="button"
              onClick={onReturnLobby}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border font-medium text-xs transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                borderColor: p.uiSurfaceBorder,
                color: p.uiMuted,
              }}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{t.gameOver.lobby}</span>
            </button>
          </div>
        </div>

        <p className="hidden sm:block mt-3 text-center text-xs" style={{ color: p.uiMuted }}>
          {t.gameOver.hotkeyHint}
        </p>
      </div>
    </div>
  );
}
