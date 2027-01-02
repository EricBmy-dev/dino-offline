import { ReactNode } from 'react';
import { Contrast, GraduationCap, Music, Vibrate, Volume2, X, ZapOff } from 'lucide-react';
import { haptics } from '../game/haptics';
import { getTranslations } from '../game/i18n';
import { SavedProgress, WorldConfig } from '../game/types';

export type SettingsPatch = Partial<
  Pick<
    SavedProgress,
    'muted' | 'musicVolume' | 'effectsVolume' | 'vibrationOn' | 'highContrast' | 'reducedEffects'
  >
>;

interface SettingsProps {
  progress: SavedProgress;
  world: WorldConfig;
  /** `preview` lets the player hear what they are changing */
  onChange: (patch: SettingsPatch, preview?: 'music' | 'effects') => void;
}

function VolumeSlider({
  icon,
  label,
  value,
  dimmed,
  world,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  dimmed: boolean;
  world: WorldConfig;
  onChange: (value: number) => void;
}) {
  const p = world.palette;
  const percent = Math.round(value * 100);
  return (
    <label
      className="flex items-center gap-2.5 min-h-[44px] text-sm font-medium"
      style={{ opacity: dimmed ? 0.55 : 1 }}
    >
      {icon}
      <span className="w-[84px] shrink-0 text-left">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={percent}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="flex-1 min-w-0 h-11 cursor-pointer touch-none"
        style={{ accentColor: p.uiAccent }}
      />
      <span
        className="w-10 text-right text-xs font-mono tabular-nums shrink-0"
        style={{ color: p.uiMuted }}
        aria-hidden="true"
      >
        {percent}%
      </span>
    </label>
  );
}

function Switch({
  icon,
  label,
  hint,
  checked,
  world,
  onToggle,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  checked: boolean;
  world: WorldConfig;
  onToggle: () => void;
}) {
  const p = world.palette;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full min-h-[44px] inline-flex items-center gap-2.5 font-medium text-sm cursor-pointer"
    >
      {icon}
      <span className="flex-1 text-left">
        {label}
        {hint && (
          <span className="block text-xs font-normal leading-snug" style={{ color: p.uiMuted }}>
            {hint}
          </span>
        )}
      </span>
      <span
        className="shrink-0 w-9 h-5 rounded-full p-0.5 transition-colors duration-150"
        style={{ backgroundColor: checked ? p.uiAccent : p.uiSurfaceBorder }}
        aria-hidden="true"
      >
        <span
          className="block w-4 h-4 rounded-full bg-white transition-transform duration-150"
          style={{ transform: checked ? 'translateX(16px)' : 'none' }}
        />
      </span>
    </button>
  );
}

/** Vibrations only make sense on a touch device that has them. */
function hasVibrations(): boolean {
  return haptics.isSupported() && window.matchMedia?.('(pointer: coarse)').matches === true;
}

/** Volumes and vibrations, shared by the settings and the pause. Moving a slider unmutes. */
export function SettingsControls({ progress, world, onChange }: SettingsProps) {
  const { language, muted, musicVolume, effectsVolume, vibrationOn } = progress;
  const p = world.palette;
  const t = getTranslations(language);
  const iconStyle = { color: p.uiAccent };

  return (
    <div className="rounded-lg border px-3.5 py-1" style={{ borderColor: p.uiSurfaceBorder }}>
      <VolumeSlider
        icon={<Music className="w-4 h-4 shrink-0" style={iconStyle} />}
        label={t.settings.music}
        value={musicVolume}
        dimmed={muted}
        world={world}
        onChange={(musicVolume) => onChange({ musicVolume, muted: false }, 'music')}
      />
      <VolumeSlider
        icon={<Volume2 className="w-4 h-4 shrink-0" style={iconStyle} />}
        label={t.settings.effects}
        value={effectsVolume}
        dimmed={muted}
        world={world}
        onChange={(effectsVolume) => onChange({ effectsVolume, muted: false }, 'effects')}
      />
      {hasVibrations() && (
        <Switch
          icon={<Vibrate className="w-4 h-4 shrink-0" style={iconStyle} />}
          label={t.settings.vibration}
          checked={vibrationOn}
          world={world}
          onToggle={() => onChange({ vibrationOn: !vibrationOn })}
        />
      )}
    </div>
  );
}

export function SettingsModal({
  progress,
  world,
  onChange,
  onReplayTutorial,
  onClose,
}: SettingsProps & { onReplayTutorial: () => void; onClose: () => void }) {
  const { language, muted, highContrast, reducedEffects } = progress;
  const p = world.palette;
  const t = getTranslations(language);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/45">
      <div
        className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-xl border p-5 sm:p-6 shadow-2xl"
        style={{ backgroundColor: p.uiSurface, borderColor: p.uiSurfaceBorder, color: p.uiText }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-title" className="font-display text-xl tracking-tight">
            {t.settings.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.settings.closeAria}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg border transition-transform duration-150 active:scale-95 cursor-pointer"
            style={{ borderColor: p.uiSurfaceBorder, color: p.uiText }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div className="rounded-lg border px-3.5" style={{ borderColor: p.uiSurfaceBorder }}>
            <Switch
              icon={<Volume2 className="w-4 h-4 shrink-0" style={{ color: p.uiAccent }} />}
              label={t.settings.sound}
              checked={!muted}
              world={world}
              onToggle={() => onChange({ muted: !muted })}
            />
          </div>

          <SettingsControls progress={progress} world={world} onChange={onChange} />

          <section>
            <h3 className="mb-1.5 text-xs font-semibold" style={{ color: p.uiMuted }}>
              {t.settings.accessibility}
            </h3>
            <div
              className="rounded-lg border px-3.5 py-1.5 flex flex-col gap-2"
              style={{ borderColor: p.uiSurfaceBorder }}
            >
              <Switch
                icon={<Contrast className="w-4 h-4 shrink-0" style={{ color: p.uiAccent }} />}
                label={t.settings.highContrast}
                hint={t.settings.highContrastHint}
                checked={highContrast}
                world={world}
                onToggle={() => onChange({ highContrast: !highContrast })}
              />
              <Switch
                icon={<ZapOff className="w-4 h-4 shrink-0" style={{ color: p.uiAccent }} />}
                label={t.settings.reducedEffects}
                hint={t.settings.reducedEffectsHint}
                checked={reducedEffects}
                world={world}
                onToggle={() => onChange({ reducedEffects: !reducedEffects })}
              />
            </div>
          </section>

          <button
            type="button"
            onClick={onReplayTutorial}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border font-medium text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer"
            style={{ borderColor: p.uiSurfaceBorder, color: p.uiText }}
          >
            <GraduationCap className="w-4 h-4 shrink-0" style={{ color: p.uiAccent }} />
            <span>{t.settings.replayTutorial}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
