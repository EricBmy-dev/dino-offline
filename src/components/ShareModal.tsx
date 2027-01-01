import { ReactNode, useEffect, useState } from 'react';
import { Copy, Download, Share2, Swords, X } from 'lucide-react';
import { Challenge, toChallengeHash } from '../game/challenge';
import { getTranslations } from '../game/i18n';
import { createScoreImage } from '../game/scoreImage';
import {
  buildShareText,
  canShare,
  describeRun,
  getGameUrl,
  shareScore,
  ShareResult,
} from '../game/share';
import { RunStats, SavedProgress, WorldConfig } from '../game/types';

interface ShareModalProps {
  progress: SavedProgress;
  world: WorldConfig;
  stats: RunStats;
  /** null when the course of the run cannot be replayed */
  challenge: Challenge | null;
  onClose: () => void;
}

/** Says for a moment what became of the message. */
function SendButton({
  icon,
  label,
  primary,
  world,
  texts,
  onSend,
}: {
  icon: ReactNode;
  label: string;
  primary: boolean;
  world: WorldConfig;
  texts: { copied: string; failed: string };
  onSend: () => Promise<ShareResult>;
}) {
  const [result, setResult] = useState<ShareResult | null>(null);
  const p = world.palette;
  return (
    <button
      type="button"
      onClick={() => void onSend().then(setResult)}
      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border font-semibold text-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer"
      style={{
        backgroundColor: primary ? p.uiAccent : 'transparent',
        borderColor: p.uiAccent,
        color: primary ? p.uiAccentText : p.uiText,
      }}
    >
      {icon}
      <span aria-live="polite">
        {result === 'copied' ? texts.copied : result === 'failed' ? texts.failed : label}
      </span>
    </button>
  );
}

export function ShareModal({ progress, world, stats, challenge, onClose }: ShareModalProps) {
  const { language, selectedSkin, selectedHat, hatTints } = progress;
  const p = world.palette;
  const t = getTranslations(language);

  // Ready before the click: browsers only open the share sheet right after one
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    let url = '';
    let closed = false;
    void createScoreImage(t, stats, world, { selectedSkin, selectedHat, hatTints })
      .then((blob) => {
        if (!blob || closed) return;
        url = URL.createObjectURL(blob);
        const file = new File([blob], `dino-offline-${stats.score}.png`, { type: 'image/png' });
        setImage({ file, url });
      })
      .catch(() => {
        // Sharing still works without the picture
      });
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [t, stats, world, selectedSkin, selectedHat, hatTints]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/45">
      <div
        className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-xl border p-5 shadow-2xl"
        style={{ backgroundColor: p.uiSurface, borderColor: p.uiSurfaceBorder, color: p.uiText }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="share-title" className="font-display text-xl tracking-tight">
            {t.share.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.share.closeAria}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg border transition-transform duration-150 active:scale-95 cursor-pointer"
            style={{ borderColor: p.uiSurfaceBorder, color: p.uiText }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {image && (
          <img
            src={image.url}
            alt={t.share.imageAlt}
            className="mt-4 mx-auto block aspect-square h-[min(36dvh,260px)] rounded-lg border"
            style={{ borderColor: p.uiSurfaceBorder }}
          />
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          <SendButton
            icon={canShare() ? <Share2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            label={canShare() ? t.share.button : t.share.copy}
            primary
            world={world}
            texts={t.share}
            onSend={() => shareScore(buildShareText(t, stats, world.id), getGameUrl(), image?.file)}
          />
          {image && (
            <a
              href={image.url}
              download={image.file.name}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border font-medium text-sm transition-transform duration-150 active:scale-[0.98]"
              style={{ borderColor: p.uiSurfaceBorder, color: p.uiText }}
            >
              <Download className="w-4 h-4" style={{ color: p.uiAccent }} />
              <span>{t.share.saveImage}</span>
            </a>
          )}
        </div>

        {challenge && (
          <section className="mt-5 pt-4 border-t" style={{ borderColor: p.uiSurfaceBorder }}>
            <h3 className="text-sm font-semibold">{t.share.challengeTitle}</h3>
            <p className="mt-1 mb-3 text-xs leading-relaxed" style={{ color: p.uiMuted }}>
              {t.share.challengeHint(challenge.score)}
            </p>
            <SendButton
              icon={<Swords className="w-4 h-4" style={{ color: p.uiAccent }} />}
              label={t.share.challengeButton}
              primary={false}
              world={world}
              texts={t.share}
              onSend={() =>
                shareScore(
                  t.share.challengeMessage(challenge.score, describeRun(t, stats, world.id)),
                  getGameUrl() + toChallengeHash(challenge)
                )
              }
            />
          </section>
        )}
      </div>
    </div>
  );
}
