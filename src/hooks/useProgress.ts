import { useCallback, useEffect, useRef, useState } from 'react';
import { ProgressPatch } from '../game/progress';
import {
  GHOSTS_STORAGE_KEY,
  hasLocalStorageCoreSave,
  loadProgressBackupFromIndexedDB,
  loadProgressSync,
  PROGRESS_STORAGE_KEY,
  requestPersistentStorage,
  saveProgress,
} from '../game/storage';
import { SavedProgress } from '../game/types';

const RESTORE_TIMEOUT_MS = 3000;

interface ProgressListener {
  /** Something was bought, won or selected. */
  onUpdate: (progress: SavedProgress) => void;
  /** The whole save was replaced: backup restored, file imported, reset or other tab. */
  onReplace: (progress: SavedProgress) => void;
  /** Whether another tab may replace the progress now (not in the middle of a run). */
  canReplace: () => boolean;
}

/** The player's saved progress: single source of truth, saved at every change. */
export function useProgress(listener: ProgressListener) {
  const [progress, setProgress] = useState(loadProgressSync);
  // Always up to date, even between two renders
  const progressRef = useRef(progress);
  const listenerRef = useRef(listener);
  listenerRef.current = listener;

  const [needsRestore] = useState(() => !hasLocalStorageCoreSave());
  // While the IndexedDB backup is being looked up, nothing may be saved over it
  const restorePendingRef = useRef(needsRestore);

  const save = useCallback(() => {
    if (!restorePendingRef.current) saveProgress(progressRef.current);
  }, []);

  const update = useCallback(
    (patch: ProgressPatch) => {
      progressRef.current = { ...progressRef.current, ...patch };
      setProgress(progressRef.current);
      listenerRef.current.onUpdate(progressRef.current);
      save();
    },
    [save]
  );

  const show = useCallback((next: SavedProgress) => {
    progressRef.current = next;
    setProgress(next);
    listenerRef.current.onReplace(next);
  }, []);

  const replace = useCallback(
    (next: SavedProgress) => {
      restorePendingRef.current = false;
      show(next);
      save();
    },
    [save, show]
  );

  useEffect(() => {
    let cancelled = false;
    requestPersistentStorage();
    save();

    // Never leave the game locked if IndexedDB hangs
    const restoreTimeout = window.setTimeout(() => {
      restorePendingRef.current = false;
    }, RESTORE_TIMEOUT_MS);

    void loadProgressBackupFromIndexedDB().then((backup) => {
      if (cancelled) return;
      window.clearTimeout(restoreTimeout);
      const shouldRestore = restorePendingRef.current;
      restorePendingRef.current = false;
      if (!backup) return;
      if (shouldRestore) {
        replace(backup);
        return;
      }

      // The ghosts may be missing from localStorage while the rest is there
      const ghostRuns = { ...progressRef.current.ghostRuns };
      let recovered = false;
      for (const [key, samples] of Object.entries(backup.ghostRuns)) {
        if ((ghostRuns[key]?.length ?? 0) < 2 && samples && samples.length >= 2) {
          ghostRuns[key] = samples;
          recovered = true;
        }
      }
      if (recovered) update({ ghostRuns });
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key !== PROGRESS_STORAGE_KEY && e.key !== GHOSTS_STORAGE_KEY) return;
      if (!listenerRef.current.canReplace() || !hasLocalStorageCoreSave()) return;
      show(loadProgressSync());
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', save);
    return () => {
      cancelled = true;
      window.clearTimeout(restoreTimeout);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pagehide', save);
    };
  }, [replace, save, show, update]);

  return { progress, progressRef, restorePendingRef, update, replace };
}
