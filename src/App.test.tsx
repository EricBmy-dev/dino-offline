import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EngineCallbacks } from './game/engine';
import { getTranslations } from './game/i18n';
import {
  createDefaultProgress,
  loadProgressBackupFromIndexedDB,
  loadProgressSync,
  PROGRESS_STORAGE_KEY,
  saveProgress,
} from './game/storage';
import { SavedProgress } from './game/types';
import { makeRunStats } from './test/runStats';

// The real engine, with a handle on its callbacks to end a run at will
let callbacks: EngineCallbacks;
vi.mock('./game/engine', async (importOriginal) => {
  const original = await importOriginal<typeof import('./game/engine')>();
  return {
    ...original,
    DinoEngine: class extends original.DinoEngine {
      constructor(...args: ConstructorParameters<typeof original.DinoEngine>) {
        super(...args);
        callbacks = args.find(
          (arg): arg is EngineCallbacks => typeof arg === 'object' && arg !== null && 'onGameOver' in arg
        )!;
      }
    },
  };
});

const saved = () => loadProgressSync();

/** Starts the app on an existing save, waiting for the backup to be in place too. */
async function startApp(overrides: Partial<SavedProgress> = {}) {
  const progress = { ...createDefaultProgress(), ...overrides };
  saveProgress(progress);
  await vi.waitFor(async () =>
    expect((await loadProgressBackupFromIndexedDB())?.coins).toBe(progress.coins)
  );
  const view = render(<App />);
  await act(async () => {});
  return view;
}

const press = (code: string, target: Element | Window = window) => fireEvent.keyDown(target, { code });
const startButton = () => screen.queryByRole('button', { name: 'Lancer la Course' });
const isPlaying = () => screen.queryByRole('button', { name: /pause/i }) !== null;
const button = (name: string | RegExp) => screen.getAllByRole('button', { name })[0];

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('restores the backup when the local save is corrupted', async () => {
    const { unmount } = await startApp({ coins: 999 });
    unmount();
    localStorage.setItem(PROGRESS_STORAGE_KEY, '{broken');
    render(<App />);
    await waitFor(() => expect(saved().coins).toBe(999));
    expect(startButton()).not.toBeNull();
  });

  it('starts with Space, even after a mouse click on a button', async () => {
    await startApp();
    const world = screen.getByRole('radio', { name: /Toundra/ });
    fireEvent.pointerDown(world);
    fireEvent.click(world);
    press('Space', world);
    expect(isPlaying()).toBe(true);
    expect(saved().selectedWorld).toBe('arctic-glacier');
  });

  it('lets Enter activate a button reached with Tab', async () => {
    await startApp();
    const quests = button('Quêtes');
    press('Tab');
    quests.focus();
    press('Enter', quests);
    expect(isPlaying()).toBe(false);
  });

  it('gives focus back when a modal closes with Escape', async () => {
    await startApp();
    press('Tab');
    const quests = button('Quêtes');
    quests.focus();
    fireEvent.click(quests);
    expect(screen.getByRole('dialog')).toBeTruthy();
    quests.blur();
    press('Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(quests);
  });

  it('pauses when the window loses focus, then resumes', async () => {
    await startApp();
    press('Space');
    expect(isPlaying()).toBe(true);
    fireEvent.blur(window);
    expect(isPlaying()).toBe(false);
    press('Space');
    expect(isPlaying()).toBe(true);
  });

  it('keeps separate records for runs with modifiers', async () => {
    await startApp({ highScores: { ...createDefaultProgress().highScores, 'classic-desert': 50 } });
    const ghost = [
      { d: 0, y: 0 },
      { d: 9, y: 0 },
    ];
    act(() => callbacks.onGameOver(makeRunStats({ score: 200, modifiers: ['turbo-15'] }), ghost));
    expect(saved().highScores['classic-desert']).toBe(50);

    fireEvent.click(button('Salon des Mondes'));
    fireEvent.click(button(/Modificateurs/));
    fireEvent.click(screen.getByRole('switch', { name: /Vitesse/ }));
    press('Escape');
    act(() => callbacks.onGameOver(makeRunStats({ score: 120, modifiers: ['turbo-15'] }), ghost));
    expect(saved().modifiedScores['classic-desert']).toBe(200);
    expect(Object.keys(saved().ghostRuns)).toEqual(['mod:classic-desert']);
  });

  it('adds up the coins of a run', async () => {
    await startApp({ coins: 10 });
    act(() =>
      callbacks.onGameOver(
        makeRunStats({
          trackCoins: 5,
          coinsCollected: 11,
          distanceBonusCoins: 4,
          totalCoinsEarned: 20,
          modifiers: ['turbo-15'],
        }),
        []
      )
    );
    expect(screen.getByText('(5 piste + 10 bonus + 5 modificateurs)')).toBeTruthy();
    expect(saved().coins).toBe(30);
    expect(saved().totalRuns).toBe(1);
  });

  it('buys and equips items while there are enough coins', async () => {
    await startApp({ coins: 80 });
    fireEvent.click(button('Boutique'));
    const shop = within(screen.getByRole('dialog'));
    const item = (name: string) =>
      shop.getByText(name).closest('button') as HTMLButtonElement;
    const buyButtons = () =>
      shop.getAllByRole('button', { name: /· \d+$/ }) as HTMLButtonElement[];
    const { skins, shop: labels } = getTranslations('fr');

    fireEvent.click(item(skins['jade-emerald'].name));
    expect(saved()).toMatchObject({ coins: 65, selectedSkin: 'jade-emerald' });
    fireEvent.click(item(skins['biome-classic'].name));
    expect(saved()).toMatchObject({ coins: 65, selectedSkin: 'biome-classic' });
    expect(item(skins['obsidian-ghost'].name).disabled).toBe(true);

    fireEvent.click(shop.getByRole('button', { name: labels.tabBoosts }));
    const [magnet, , shield] = buyButtons();
    fireEvent.click(shield);
    expect(saved()).toMatchObject({ coins: 45, shieldCharges: 1 });
    fireEvent.click(magnet);
    expect(saved()).toMatchObject({ coins: 10, magnetLevel: 1 });
    expect(buyButtons().every((b) => b.disabled)).toBe(true);
  });

  it('asks before replacing the progress with an imported file', async () => {
    await startApp({ coins: 77 });
    fireEvent.click(button('Profil'));
    fireEvent.click(button(/Sauvegarde/));
    const file = new File([JSON.stringify({ coins: 5, totalRuns: 7 })], 'save.json');
    const pick = () =>
      fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [file] } });
    pick();
    await screen.findByText(/5 pièces, 7 courses/);
    expect(saved().coins).toBe(77);
    fireEvent.click(button('Remplacer ma progression'));
    expect(saved().coins).toBe(5);
  });

  it('claims every reward once', async () => {
    await startApp({ coins: 0 });
    act(() => callbacks.onGameOver(makeRunStats({ score: 120 }), []));
    const before = saved().coins;
    fireEvent.click(button(/Quêtes \(/));
    fireEvent.click(button(/Tout Réclamer/));
    const after = saved();
    expect(after.coins).toBeGreaterThan(before);
    expect(after.achievements['first-run'].claimed).toBe(true);
    expect(screen.queryByRole('button', { name: /Tout Réclamer/ })).toBeNull();
  });

  it('sets the music volume from the pause menu, and remembers it', async () => {
    await startApp();
    press('Space');
    press('Escape');
    fireEvent.change(screen.getByRole('slider', { name: 'Musique' }), { target: { value: '30' } });
    expect(saved()).toMatchObject({ musicVolume: 0.3, effectsVolume: 1, muted: false });
  });

  it('turns the sound back on when a volume is changed while muted', async () => {
    await startApp({ muted: true, musicVolume: 0.5 });
    fireEvent.click(button('Réglages'));
    fireEvent.change(screen.getByRole('slider', { name: 'Bruitages' }), {
      target: { value: '80' },
    });
    expect(saved()).toMatchObject({ muted: false, effectsVolume: 0.8, musicVolume: 0.5 });
  });

  it('teaches a new player once, and again on request', async () => {
    await startApp();
    press('Space');
    act(() => callbacks.onTutorialChange('jump'));
    expect(screen.getByRole('status').textContent).toContain('Appuyez sur Espace pour sauter');
    fireEvent.click(button('Passer'));
    expect(saved().tutorialDone).toBe(true);
    expect(screen.getByRole('status').textContent).toContain('Bravo');

    press('Escape');
    fireEvent.click(button('Salon des Mondes'));
    fireEvent.click(button(/Défi du Jour/));
    fireEvent.click(button('Réglages'));
    fireEvent.click(button('Revoir le tutoriel'));
    expect(isPlaying()).toBe(true);
    expect(saved()).toMatchObject({ tutorialDone: false, selectedMode: 'world' });
  });

  it('shows what was won and what is close at the end of a run', async () => {
    await startApp({ highScores: { ...createDefaultProgress().highScores, 'classic-desert': 240 } });
    act(() => callbacks.onGameOver(makeRunStats({ score: 220, trackCoins: 21 }), []));
    expect(screen.getByText('Nouvelle étoile : +25 pièces')).toBeTruthy();
    expect(screen.getByText('Plus que 21 points pour votre record')).toBeTruthy();
    expect(saved().coins).toBe(25);

    fireEvent.click(button(/Quêtes/));
    fireEvent.click(button(/Étoiles 1\/21/));
    expect(screen.getByText('Vaincre le Boss Alpha')).toBeTruthy();
  });

  it('pays the daily streak once a day and keeps the score in the history', async () => {
    await startApp({ selectedMode: 'daily' });
    act(() => callbacks.onGameOver(makeRunStats({ mode: 'daily', score: 90 }), []));
    expect(screen.getByText('Défi du jour, série de 1 : +5 pièces')).toBeTruthy();
    act(() => callbacks.onGameOver(makeRunStats({ mode: 'daily', score: 130 }), []));
    expect(screen.queryByText(/série de/)).toBeNull();
    expect(saved().coins).toBe(5);
    expect(saved().dailyHistory).toMatchObject([{ score: 130 }]);
    fireEvent.click(button('Profil'));
    fireEvent.click(button('Records'));
    expect(screen.getByText('Série : 1 · Meilleure : 1')).toBeTruthy();
  });

  it('copies the score from the end screen', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await startApp();
    press('Space');
    act(() => callbacks.onGameOver(makeRunStats({ score: 321 }), []));
    fireEvent.click(button('Partager'));
    expect(await screen.findByRole('button', { name: 'Copié !' })).toBeTruthy();
    expect(writeText.mock.calls[0][0]).toContain('321 points');
  });
});

it('shows a recovery screen when the interface crashes', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const Broken = () => {
    throw new Error('boom');
  };
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>
  );
  expect(screen.getByRole('alert').textContent).toContain('Le jeu a planté');
});
