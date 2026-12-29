import { useSyncExternalStore } from 'react';

/** Chrome and Edge only: Safari and Firefox install from their own menu. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

/** What the lobby can offer: install the game, or switch to the version just downloaded. */
export type AppAction = 'install' | 'update' | null;

let installPrompt: InstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const getAppAction = (): AppAction =>
  waitingWorker ? 'update' : installPrompt ? 'install' : null;

/** Makes the game available offline and watches for new versions. */
export function startPwa() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    notify();
  });

  // The dev server has no service worker
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    void registerServiceWorker().catch(() => {
      // Private browsing or blocked storage: the game still works online
    });
  }
}

async function registerServiceWorker() {
  const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });

  const showWaiting = () => {
    // Without a controller this is the first install, not an update
    waitingWorker = navigator.serviceWorker.controller ? registration.waiting : null;
    notify();
  };
  showWaiting();
  const watchInstall = () =>
    registration.installing?.addEventListener('statechange', showWaiting);
  watchInstall();
  registration.addEventListener('updatefound', watchInstall);

  // An installed game can stay open for days
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) registration.update().catch(() => {});
  });
}

/** Reloads the page, on the latest downloaded version if there is one. */
export function reloadApp() {
  if (!waitingWorker) {
    window.location.reload();
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
    once: true,
  });
  waitingWorker.postMessage('activate-update');
}

export function runAppAction() {
  if (waitingWorker) {
    reloadApp();
    return;
  }
  // The browser accepts a single use of this event
  void installPrompt?.prompt();
  installPrompt = null;
  notify();
}

export function useAppAction(): AppAction {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getAppAction);
}
