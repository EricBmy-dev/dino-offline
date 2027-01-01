import { TranslationBundle } from './i18n';
import { RunStats, WorldId } from './types';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** The world or the mode, and the modifiers. */
export function describeRun(t: TranslationBundle, stats: RunStats, worldId: WorldId): string {
  const place =
    stats.mode === 'relay'
      ? t.gameOver.relayLabel
      : stats.mode === 'daily'
        ? t.gameOver.dailyLabel
        : t.worlds[worldId].name;
  const names = stats.modifiers.map((id) => t.modifiersModal.items[id].name);
  return names.length > 0 ? `${place}, ${names.join(' + ')}` : place;
}

export function buildShareText(t: TranslationBundle, stats: RunStats, worldId: WorldId): string {
  return t.share.message(stats.score, describeRun(t, stats, worldId), stats.mode === 'daily');
}

/** The address of the game, without what may follow it. */
export function getGameUrl(): string {
  return new URL('.', window.location.href).href;
}

export function canShare(): boolean {
  return typeof navigator.share === 'function';
}

/**
 * Opens the share sheet of the device, with the picture where it is accepted, or copies the message
 * where there is no share sheet.
 */
export async function shareScore(text: string, url: string, image?: File): Promise<ShareResult> {
  if (canShare()) {
    const files = image ? [image] : [];
    const withImage = files.length > 0 && navigator.canShare?.({ files }) === true;
    try {
      await navigator.share(withImage ? { text, url, files } : { text, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Refused by the browser: copying may still work
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
