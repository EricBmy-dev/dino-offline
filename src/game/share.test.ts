import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeRunStats } from '../test/runStats';
import { getTranslations } from './i18n';
import { buildShareText, shareScore } from './share';

const URL_ = 'https://example.com/jeu/';

function setNavigator(share: unknown, writeText: unknown) {
  vi.stubGlobal('navigator', { share, clipboard: { writeText } });
}

afterEach(() => vi.unstubAllGlobals());

describe('sharing a score', () => {
  it('says where the score was made', () => {
    const fr = getTranslations('fr');
    const text = (overrides: Parameters<typeof makeRunStats>[0]) =>
      buildShareText(fr, makeRunStats({ score: 432, ...overrides }), 'primal-jungle');
    expect(text({ mode: 'world' })).toContain('432 points sur Dino Offline (Jungle Primitive)');
    expect(text({ mode: 'relay' })).toContain('(Tour du Monde)');
    expect(text({ mode: 'daily' })).toContain('le même pour tous');
    expect(text({ mode: 'world', modifiers: ['inverted-gravity'] })).toContain('Gravité Inversée');
  });

  it('uses the share sheet, and does not copy when the player cancels', async () => {
    const writeText = vi.fn();
    const share = vi.fn().mockResolvedValueOnce(undefined);
    setNavigator(share, writeText);
    expect(await shareScore('Bravo', URL_)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: 'Bravo', url: URL_ });
    share.mockRejectedValueOnce(new DOMException('', 'AbortError'));
    expect(await shareScore('Bravo', URL_)).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the message where there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
    setNavigator(undefined, writeText);
    expect(await shareScore('Bravo', URL_)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(`Bravo\n${URL_}`);
    expect(await shareScore('Bravo', URL_)).toBe('failed');
  });

  it('adds the picture only where files are accepted', async () => {
    const image = new File(['png'], 'score.png', { type: 'image/png' });
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
    vi.stubGlobal('navigator', { share, canShare });
    await shareScore('Bravo', URL_, image);
    expect(share).toHaveBeenLastCalledWith({ text: 'Bravo', url: URL_, files: [image] });
    await shareScore('Bravo', URL_, image);
    expect(share).toHaveBeenLastCalledWith({ text: 'Bravo', url: URL_ });
  });
});
