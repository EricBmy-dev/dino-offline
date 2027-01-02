import { ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Coins,
  Flame,
  Hourglass,
  Pause,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { HudState, HudStore, useHud } from '../game/hud';
import { getTranslations } from '../game/i18n';
import { computeModifierBonusPct } from '../game/modifiers';
import { GameMode, Language, RunModifierId, WorldConfig } from '../game/types';
import { CoinIcon } from './CustomizeModal';

interface GameHudProps {
  hud: HudStore;
  language: Language;
  mode: GameMode;
  world: WorldConfig;
  highScore: number;
  activeModifiers: RunModifierId[];
  /** Replaces the name of the mode, for the training and the challenges */
  tag?: string | null;
  /** Score of the friend to beat */
  target?: number;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
  onDuckStart: () => void;
  onDuckEnd: () => void;
  onSkipTutorial: () => void;
}

type Translations = ReturnType<typeof getTranslations>;

interface HudPartProps {
  hud: HudStore;
  world: WorldConfig;
  t: Translations;
}

const AMBER = '#F59E0B';
const GOLD = '#FACC15';
const RED = '#EF4444';

/** Mode, world, speed and tier. Phones only show the mode and the speed. */
function RunStatus({ hud, mode, tag, world, t }: HudPartProps & { mode: GameMode; tag?: string | null }) {
  const speed = useHud(hud, (s) => s.speedMultiplier.toFixed(1));
  const tier = useHud(hud, (s) => s.difficultyTier);
  const p = world.palette;
  const modeTag =
    tag ?? (mode === 'relay' ? t.hud.relayTag : mode === 'daily' ? t.hud.dailyTag : null);
  const separator = (
    <span className="mx-1.5" aria-hidden="true">
      ·
    </span>
  );

  return (
    <>
      <span
        className="sm:hidden inline-flex items-center gap-1.5 text-xs font-mono tabular-nums ml-0.5 truncate"
        style={{ color: p.uiMuted }}
      >
        {modeTag && (
          <span className="font-sans font-semibold truncate" style={{ color: p.uiAccent }}>
            {modeTag}
          </span>
        )}
        <span className="shrink-0" style={{ color: p.uiText }}>
          {speed}x
        </span>
      </span>

      <span
        className="hidden sm:inline text-xs font-medium ml-1 truncate"
        style={{ color: p.uiMuted }}
      >
        {modeTag && (
          <>
            <span className="font-semibold" style={{ color: p.uiAccent }}>
              {modeTag}
            </span>
            {separator}
          </>
        )}
        <span>{t.worlds[world.id].name}</span>
        {separator}
        <span className="font-mono tabular-nums" style={{ color: p.uiText }}>
          {speed}x
        </span>
        {separator}
        <span>{t.hud.tiers[tier] ?? t.hud.tiers[1]}</span>
      </span>
    </>
  );
}

function ShieldBadge({ hud, t }: Omit<HudPartProps, 'world'>) {
  const active = useHud(hud, (s) => s.shieldActive);
  if (!active) return null;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold ml-0.5 sm:ml-1 shrink-0"
      style={{ color: '#0EA5E9' }}
      title={t.hud.shieldTitle}
    >
      <Shield className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">{t.hud.shield}</span>
    </span>
  );
}

function ScoreCounter({
  hud,
  world,
  highScore,
}: Omit<HudPartProps, 't'> & { highScore: number }) {
  const score = useHud(hud, (s) => s.score);
  const runCoins = useHud(hud, (s) => s.runCoins);
  const isMilestone = useHud(hud, (s) => s.milestoneActive);
  const p = world.palette;

  return (
    <div
      className="font-mono font-bold text-base sm:text-xl tracking-wider tabular-nums flex items-center gap-3 sm:gap-5 shrink-0"
      style={{ color: p.uiText }}
    >
      <span className="inline-flex items-center gap-1 text-sm sm:text-base">
        <CoinIcon size={15} />
        <span>+{runCoins}</span>
      </span>
      <span className="hidden sm:inline" style={{ color: p.uiMuted }}>
        HI {String(Math.max(highScore, score)).padStart(5, '0')}
      </span>
      <span
        className="transition-opacity duration-150"
        style={{
          color: isMilestone ? p.uiAccent : p.uiText,
          opacity: isMilestone ? 1 : 0.95,
        }}
      >
        {String(score).padStart(5, '0')}
      </span>
    </div>
  );
}

/** An alert with a bar showing the time left. Only the bar re-renders as time goes by. */
function TimedAlert({
  hud,
  world,
  color,
  icon,
  text,
  timeLeft,
}: Omit<HudPartProps, 't'> & {
  color: string;
  icon: ReactNode;
  text: string;
  timeLeft: (state: HudState) => number;
}) {
  return (
    <span className="inline-flex flex-col" style={{ color }}>
      <span className="inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums leading-none">
        {icon}
        <span>{text}</span>
      </span>
      <span
        className="mt-1 h-[2px] w-full rounded-full overflow-hidden"
        style={{ backgroundColor: world.palette.uiSurfaceBorder }}
      >
        <TimeBar hud={hud} color={color} timeLeft={timeLeft} />
      </span>
    </span>
  );
}

function TimeBar({
  hud,
  color,
  timeLeft,
}: {
  hud: HudStore;
  color: string;
  timeLeft: (state: HudState) => number;
}) {
  const percent = useHud(hud, (s) => Math.round(timeLeft(s) * 100));
  return (
    <span
      className="block h-full transition-none"
      style={{ width: `${percent}%`, backgroundColor: color }}
    />
  );
}

function ComboAlert({ hud, world, t }: HudPartProps) {
  const combo = useHud(hud, (s) => s.combo);
  if (combo === 0) return null;
  return (
    <TimedAlert
      hud={hud}
      world={world}
      color={AMBER}
      icon={<Zap className="w-3.5 h-3.5 shrink-0" />}
      text={`×${combo} ${t.hud.nearMissTag}`}
      timeLeft={(s) => s.comboTimerRatio}
    />
  );
}

function FrenzyAlert({ hud, world, t }: HudPartProps) {
  const phase = useHud(hud, (s) => s.frenzyPhase);
  const wave = useHud(hud, (s) => s.frenzyWaveCount);
  if (phase === 'none') return null;
  return (
    <TimedAlert
      hud={hud}
      world={world}
      color={AMBER}
      icon={<Flame className="w-3.5 h-3.5 shrink-0" />}
      text={phase === 'warning' ? t.hud.frenzyWarning : `${t.hud.frenzyActive} #${wave}`}
      timeLeft={(s) => s.frenzyTimerRatio}
    />
  );
}

function SpecialEventAlert({ hud, world, t }: HudPartProps) {
  const kind = useHud(hud, (s) => s.specialEvent.kind);
  const phase = useHud(hud, (s) => s.specialEvent.phase);
  const bossPass = useHud(hud, (s) => s.specialEvent.bossPass);
  const bossTotal = useHud(hud, (s) => s.specialEvent.bossTotal);
  const bossLane = useHud(hud, (s) => s.specialEvent.bossLane);
  if (kind === 'none' || phase === 'none') return null;

  const isWarning = phase === 'warning';
  if (kind === 'starfall') {
    return (
      <TimedAlert
        hud={hud}
        world={world}
        color={GOLD}
        icon={<Sparkles className="w-3.5 h-3.5 shrink-0" />}
        text={isWarning ? t.hud.starfallWarning : t.hud.starfallActive}
        timeLeft={(s) => s.specialEvent.timerRatio}
      />
    );
  }
  const advice = bossLane === 'high' ? t.hud.alphaBossDuck : t.hud.alphaBossJump;
  return (
    <TimedAlert
      hud={hud}
      world={world}
      color={RED}
      icon={<AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
      text={
        isWarning
          ? t.hud.alphaBossWarning
          : `${t.hud.alphaBossPass(bossPass, bossTotal)} · ${advice}`
      }
      timeLeft={(s) => s.specialEvent.timerRatio}
    />
  );
}

function PowerUpAlert({ hud, world, t }: HudPartProps) {
  const kind = useHud(hud, (s) => s.powerUp);
  if (kind === 'none') return null;
  const Icon = kind === 'slow-motion' ? Hourglass : Coins;
  return (
    <TimedAlert
      hud={hud}
      world={world}
      color={kind === 'slow-motion' ? '#8B5CF6' : GOLD}
      icon={<Icon className="w-3.5 h-3.5 shrink-0" />}
      text={t.hud.powerUps[kind]}
      timeLeft={(s) => s.powerUpTimerRatio}
    />
  );
}

function ChallengeTarget({ hud, world, t, target }: HudPartProps & { target: number }) {
  const beaten = useHud(hud, (s) => s.score > target);
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums"
      style={{ color: beaten ? '#22C55E' : world.palette.uiAccent }}
    >
      <Swords className="w-3.5 h-3.5 shrink-0" />
      <span>
        {t.challenge.toBeat} {target}
        {beaten && ' ✓'}
      </span>
    </span>
  );
}

function HazardAlert({ hud, world, t }: HudPartProps) {
  const alert = useHud(hud, (s) => s.hazardAlert);
  if (alert === 'none') return null;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold"
      style={{ color: world.palette.uiAccent }}
    >
      <Wind className="w-3.5 h-3.5 shrink-0" />
      <span>{t.hud.hazards[alert]}</span>
    </span>
  );
}

function ModifierTags({
  modifiers,
  world,
  t,
}: Omit<HudPartProps, 'hud'> & { modifiers: RunModifierId[] }) {
  const bonusPct = computeModifierBonusPct(modifiers);
  if (bonusPct === 0) return null;
  return (
    <>
      {modifiers.includes('hardcore-zero-error') && (
        <span
          className="inline-flex items-center gap-1 text-xs font-mono font-bold"
          style={{ color: RED }}
        >
          <Skull className="w-3.5 h-3.5 shrink-0" />
          <span>{t.hud.hardcoreTag}</span>
        </span>
      )}
      <span
        className="inline-flex items-center text-xs font-mono font-bold tabular-nums"
        style={{ color: world.palette.uiAccent }}
      >
        {t.hud.modifiersHud(bonusPct)}
      </span>
    </>
  );
}

/** What the tutorial asks for, worded for a touch screen or a keyboard. */
function TutorialCard({ hud, world, t, onSkip }: HudPartProps & { onSkip: () => void }) {
  const prompt = useHud(hud, (s) => s.tutorial);
  if (prompt === 'none') return null;
  const p = world.palette;
  const text = t.hud.tutorial;
  const [touch, keys] =
    prompt === 'jump'
      ? [text.jumpTouch, text.jumpKeys]
      : prompt === 'duck'
        ? [text.duckTouch, text.duckKeys]
        : [text.go, text.go];

  return (
    <div
      className="absolute left-1/2 top-[20%] -translate-x-1/2 w-max max-w-[92vw] rounded-xl border shadow-xl px-4 py-3 flex items-center gap-3 text-sm sm:text-base font-semibold"
      style={{ backgroundColor: p.uiSurface, borderColor: p.uiAccent, color: p.uiText }}
      role="status"
    >
      {prompt === 'jump' && <ArrowUp className="w-5 h-5 shrink-0" style={{ color: p.uiAccent }} />}
      {prompt === 'duck' && (
        <ArrowDown className="w-5 h-5 shrink-0" style={{ color: p.uiAccent }} />
      )}
      <span className="hidden max-sm:inline [@media(pointer:coarse)]:inline">{touch}</span>
      <span className="max-sm:hidden [@media(pointer:coarse)]:hidden">{keys}</span>
      {prompt !== 'go' && (
        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto min-h-[40px] px-3 rounded-lg border text-xs font-medium cursor-pointer shrink-0"
          style={{ borderColor: p.uiSurfaceBorder, color: p.uiMuted }}
        >
          {text.skip}
        </button>
      )}
    </div>
  );
}

export function GameHud({
  hud,
  language,
  mode,
  world,
  highScore,
  activeModifiers,
  tag,
  target,
  muted,
  onPause,
  onToggleMute,
  onJumpStart,
  onJumpEnd,
  onDuckStart,
  onDuckEnd,
  onSkipTutorial,
}: GameHudProps) {
  const p = world.palette;
  const t = getTranslations(language);

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-6 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none select-none">
      {/* Top Perimeter HUD */}
      <div className="w-full max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Pause, Mute, Mode/World/Speed, Shield */}
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
            <button
              type="button"
              onClick={onPause}
              aria-label={t.hud.pauseAria}
              className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] px-2.5 rounded-lg border text-xs font-medium transition-transform duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: p.uiSurface,
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              <Pause className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.lobby.unmuteAria : t.lobby.muteAria}
              className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] px-2.5 rounded-lg border text-xs font-medium transition-transform duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: p.uiSurface,
                borderColor: p.uiSurfaceBorder,
                color: p.uiText,
              }}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <RunStatus hud={hud} mode={mode} tag={tag} world={world} t={t} />
            <ShieldBadge hud={hud} t={t} />
          </div>

          <ScoreCounter hud={hud} world={world} highScore={highScore} />
        </div>

        {/* Second row for passing alerts, so that narrow screens are not crowded */}
        <div className="mt-2 empty:hidden flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {target !== undefined && (
            <ChallengeTarget hud={hud} world={world} t={t} target={target} />
          )}
          <PowerUpAlert hud={hud} world={world} t={t} />
          <ComboAlert hud={hud} world={world} t={t} />
          <FrenzyAlert hud={hud} world={world} t={t} />
          <SpecialEventAlert hud={hud} world={world} t={t} />
          <HazardAlert hud={hud} world={world} t={t} />
          <ModifierTags modifiers={activeModifiers} world={world} t={t} />
        </div>
      </div>

      <TutorialCard hud={hud} world={world} t={t} onSkip={onSkipTutorial} />

      {/* Touch Controls for Mobile & Touch Tablets */}
      <div className="hidden max-sm:flex [@media(pointer:coarse)]:flex items-end justify-between gap-4 w-full pointer-events-auto pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            onDuckStart();
          }}
          onPointerUp={onDuckEnd}
          onPointerCancel={onDuckEnd}
          onContextMenu={(e) => e.preventDefault()}
          className="min-w-[116px] min-h-[56px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 touch-none select-none"
          style={{
            backgroundColor: p.uiSurface,
            borderColor: p.uiSurfaceBorder,
            color: p.uiText,
          }}
        >
          <ArrowDown className="w-4 h-4 shrink-0" />
          <span>{t.hud.duck}</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            onJumpStart();
          }}
          onPointerUp={onJumpEnd}
          onPointerCancel={onJumpEnd}
          onContextMenu={(e) => e.preventDefault()}
          className="min-w-[128px] min-h-[56px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 touch-none select-none"
          style={{
            backgroundColor: p.uiAccent,
            color: p.uiAccentText,
          }}
        >
          <ArrowUp className="w-4 h-4 shrink-0" />
          <span>{t.hud.jump}</span>
        </button>
      </div>
    </div>
  );
}
