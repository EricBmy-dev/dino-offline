import { Component, ReactNode } from 'react';
import { loadProgressSync } from '../game/storage';
import { reloadApp } from '../pwa';

// Kept separate from i18n.ts so this screen depends on as little game code as possible
const TEXT = {
  fr: {
    title: 'Le jeu a planté',
    body: 'Votre progression enregistrée est conservée. Rechargez la page pour reprendre.',
    reload: 'Recharger',
  },
  en: {
    title: 'The game crashed',
    body: 'Your saved progress is safe. Reload the page to continue.',
    reload: 'Reload',
  },
};

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const text = TEXT[loadProgressSync().language];
    return (
      <main
        role="alert"
        className="h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center bg-neutral-100 text-neutral-900"
      >
        <h1 className="font-display text-xl">{text.title}</h1>
        <p className="max-w-sm text-sm">{text.body}</p>
        <button
          type="button"
          onClick={reloadApp}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-neutral-900 text-white text-sm font-semibold cursor-pointer"
        >
          {text.reload}
        </button>
      </main>
    );
  }
}
