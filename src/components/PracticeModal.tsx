import { useState } from 'react';
import { Dumbbell, X } from 'lucide-react';
import { getTranslations } from '../game/i18n';
import { PRACTICE_LEVELS } from '../game/session';
import { Language, WorldConfig, WorldId } from '../game/types';
import { WORLDS } from '../game/worlds';
import { WorldEmblem } from './WorldEmblem';

interface PracticeModalProps {
  language: Language;
  /** Colours of the window, and world proposed first */
  world: WorldConfig;
  onStart: (worldId: WorldId, level: number) => void;
  onClose: () => void;
}

export function PracticeModal({ language, world, onStart, onClose }: PracticeModalProps) {
  const [worldId, setWorldId] = useState(world.id);
  const [level, setLevel] = useState(1);
  const p = world.palette;
  const t = getTranslations(language);
  const choiceStyle = (selected: boolean) => ({
    borderColor: selected ? p.uiAccent : p.uiSurfaceBorder,
    boxShadow: selected ? `inset 0 0 0 1px ${p.uiAccent}` : 'none',
  });

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/45">
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-xl border p-5 sm:p-6 shadow-2xl"
        style={{ backgroundColor: p.uiSurface, borderColor: p.uiSurfaceBorder, color: p.uiText }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="practice-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="practice-title" className="font-display text-lg sm:text-xl tracking-tight">
              {t.practice.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: p.uiMuted }}>
              {t.practice.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.practice.closeAria}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg border transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
            style={{ borderColor: p.uiSurfaceBorder, color: p.uiText }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4" role="radiogroup" aria-label={t.practice.world}>
          <p className="text-xs font-semibold">{t.practice.world}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {WORLDS.map(({ id }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={worldId === id}
                onClick={() => setWorldId(id)}
                className="min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                style={choiceStyle(worldId === id)}
              >
                <WorldEmblem worldId={id} />
                <span className="min-w-0">{t.worlds[id].name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4" role="radiogroup" aria-label={t.practice.speed}>
          <p className="text-xs font-semibold">{t.practice.speed}</p>
          <div className="mt-2 grid grid-cols-2 min-[400px]:grid-cols-4 gap-2">
            {PRACTICE_LEVELS.map(({ speed }, index) => (
              <button
                key={speed}
                type="button"
                role="radio"
                aria-checked={level === index}
                onClick={() => setLevel(index)}
                className="min-h-[52px] px-1.5 py-1.5 rounded-lg border text-center text-xs font-medium cursor-pointer"
                style={choiceStyle(level === index)}
              >
                <span className="block font-mono font-bold text-sm">{speed.toFixed(1)}x</span>
                <span style={{ color: p.uiMuted }}>{t.practice.speeds[index]}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStart(worldId, level)}
          className="mt-5 w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer"
          style={{ backgroundColor: p.uiAccent, color: p.uiAccentText }}
        >
          <Dumbbell className="w-4 h-4" />
          <span>{t.practice.start}</span>
        </button>
      </div>
    </div>
  );
}
