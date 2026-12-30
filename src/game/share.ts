import { TranslationBundle } from './i18n';
import { computeModifierBonusPct } from './modifiers';
import { RunStats, WorldId } from './types';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

export function buildShareText(t: TranslationBundle, stats: RunStats, worldId: WorldId): string {
  const place =
    stats.mode === 'relay'
      ? t.gameOver.relayLabel
      : stats.mode === 'daily'
        ? t.gameOver.dailyLabel
        : t.worlds[worldId].name;
  const names = stats.modifiers.map((id) => t.modifiersModal.items[id].name);
  const where = computeModifierBonusPct(stats.modifiers) > 0 ? `${place}, ${names.join(' + ')}` : place;
  return t.share.message(stats.score, where, stats.mode === 'daily');
}

/** The address of the game, without what may follow it. */
export function getGameUrl(): string {
  return new URL('.', window.location.href).href;
}

/** Opens the share sheet of the device, or copies the message where there is none. */
export async function shareScore(text: string, url: string): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text, url });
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
