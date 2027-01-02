import { RefObject, useEffect, useRef } from 'react';
import { DinoEngine } from '../game/engine';
import { GameState } from '../game/types';

interface KeyboardControls {
  gameStateRef: RefObject<GameState>;
  engineRef: RefObject<DinoEngine | null>;
  modalOpen: boolean;
  onCloseModal: () => void;
  /** Selects the next (1) or previous (-1) world in the lobby. */
  onChangeWorld: (step: 1 | -1) => void;
  onStartRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onReturnLobby: () => void;
}

// A key still pressed from the run must not start the next one right away
export const RESTART_DELAY_MS = 240;

/** Keyboard shortcuts, and automatic pause when the player looks elsewhere. */
export function useKeyboardControls(controls: KeyboardControls) {
  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  // Enter/Space activate the focused button only when it was reached with Tab,
  // so a mouse click followed by Space still starts a run
  const tabNavigationRef = useRef(false);
  const gameOverTimestampRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const c = controlsRef.current;
      const engine = c.engineRef.current;
      if (e.code === 'Tab') tabNavigationRef.current = true;

      if (c.modalOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          c.onCloseModal();
        }
        return;
      }

      const state = c.gameStateRef.current;
      const isConfirm = e.code === 'Enter' || e.code === 'Space';

      if (
        state !== 'PLAYING' &&
        tabNavigationRef.current &&
        isConfirm &&
        e.target instanceof Element &&
        e.target.closest('button, a[href], input, select, textarea')
      ) {
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
      }

      // Ducking may repeat, everything else reacts once per press
      if (state === 'PLAYING' && (e.code === 'ArrowDown' || e.code === 'KeyS')) {
        engine?.handleDuckDown();
        return;
      }
      if (e.repeat) return;

      switch (state) {
        case 'TITLE_MENU':
          if (isConfirm) c.onStartRun();
          else if (e.code === 'ArrowRight' || e.code === 'KeyD') c.onChangeWorld(1);
          else if (e.code === 'ArrowLeft' || e.code === 'KeyA') c.onChangeWorld(-1);
          break;
        case 'PLAYING':
          if (e.code === 'Escape' || e.code === 'KeyP') c.onPause();
          else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
            engine?.handleJumpDown();
          }
          break;
        case 'PAUSED':
          if (isConfirm || e.code === 'Escape' || e.code === 'KeyP') c.onResume();
          break;
        case 'GAME_OVER':
          if (isConfirm) {
            if (performance.now() - gameOverTimestampRef.current > RESTART_DELAY_MS) {
              c.onStartRun();
            }
          } else if (e.code === 'Escape') {
            c.onReturnLobby();
          }
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = controlsRef.current.engineRef.current;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') engine?.handleJumpUp();
      if (e.code === 'ArrowDown' || e.code === 'KeyS') engine?.handleDuckUp();
    };

    const onBlur = () => {
      controlsRef.current.engineRef.current?.clearInputs();
      controlsRef.current.onPause();
    };

    const onVisibilityChange = () => {
      if (document.hidden) controlsRef.current.onPause();
    };

    const onPointerDown = () => {
      tabNavigationRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return { tabNavigationRef, gameOverTimestampRef };
}
