import { Swords } from 'lucide-react';
import { Challenge } from '../game/challenge';
import { getTranslations } from '../game/i18n';
import { Language, WorldConfig } from '../game/types';

interface ChallengeModalProps {
  language: Language;
  world: WorldConfig;
  /** null when the link could not be read */
  challenge: Challenge | null;
  onAccept: () => void;
  onClose: () => void;
}

const focusWithoutScroll = (button: HTMLButtonElement | null) =>
  button?.focus({ preventScroll: true });

/** What a friend sent: shown when the game is opened with a challenge link. */
export function ChallengeModal({
  language,
  world,
  challenge,
  onAccept,
  onClose,
}: ChallengeModalProps) {
  const p = world.palette;
  const t = getTranslations(language);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/45">
      <div
        className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-xl border p-5 sm:p-6 shadow-2xl text-center"
        style={{ backgroundColor: p.uiSurface, borderColor: p.uiSurfaceBorder, color: p.uiText }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="challenge-title"
      >
        <h2 id="challenge-title" className="font-display text-xl tracking-tight">
          {t.challenge.title}
        </h2>
        {challenge ? (
          <>
            <p className="mt-2 text-sm font-semibold break-words">
              {t.challenge.intro(challenge.name)}
            </p>
            <div
              className="mt-4 py-3.5 border-y text-xs"
              style={{ borderColor: p.uiSurfaceBorder, color: p.uiMuted }}
            >
              <p>{t.challenge.target}</p>
              <p className="my-1 font-display text-4xl" style={{ color: p.uiAccent }}>
                {challenge.score}
              </p>
              <p>
                {[
                  t.worlds[challenge.worldId].name,
                  ...challenge.modifiers.map((id) => t.modifiersModal.items[id].name),
                ].join(' · ')}
              </p>
            </div>
            <p className="mt-3.5 text-xs leading-relaxed" style={{ color: p.uiMuted }}>
              {t.challenge.rules}
            </p>
            {(challenge.shield || challenge.headStart) && (
              <p className="mt-2 text-xs leading-relaxed font-semibold">
                {t.challenge.help(challenge.shield, challenge.headStart)}
              </p>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm leading-relaxed">{t.challenge.invalid}</p>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {challenge && (
            <button
              type="button"
              // Enter accepts, and the title stays in view on small screens
              ref={focusWithoutScroll}
              onClick={onAccept}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: p.uiAccent, color: p.uiAccentText }}
            >
              <Swords className="w-4 h-4" />
              <span>{t.challenge.accept}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border font-medium text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer"
            style={{ borderColor: p.uiSurfaceBorder, color: p.uiMuted }}
          >
            {challenge ? t.challenge.later : t.pause.lobby}
          </button>
        </div>
      </div>
    </div>
  );
}
