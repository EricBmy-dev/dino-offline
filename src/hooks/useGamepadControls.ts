import { RefObject, useEffect, useRef } from 'react';
import { DinoEngine } from '../game/engine';
import { GameState } from '../game/types';
import { RESTART_DELAY_MS } from './useKeyboardControls';

interface GamepadControls {
  gameStateRef: RefObject<GameState>;
  engineRef: RefObject<DinoEngine | null>;
  gameOverTimestampRef: RefObject<number>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onChangeWorld: (step: 1 | -1) => void;
  onStartRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onReturnLobby: () => void;
}

const STICK_THRESHOLD = 0.55;

interface PadState {
  /** A, or up */
  jump: boolean;
  /** B, a trigger, or down */
  duck: boolean;
  confirm: boolean;
  back: boolean;
  start: boolean;
  left: boolean;
  right: boolean;
}

const RELEASED: PadState = {
  jump: false,
  duck: false,
  confirm: false,
  back: false,
  start: false,
  left: false,
  right: false,
};

/** All connected gamepads as one. The numbers are those of the W3C "standard" layout. */
function readGamepads(): PadState | null {
  const pads = navigator.getGamepads().filter((pad) => pad?.connected);
  if (pads.length === 0) return null;
  const pressed = (...buttons: number[]) =>
    pads.some((pad) => buttons.some((button) => pad?.buttons[button]?.pressed));
  const stick = (axis: number, direction: 1 | -1) =>
    pads.some((pad) => (pad?.axes[axis] ?? 0) * direction > STICK_THRESHOLD);
  return {
    jump: pressed(0, 12) || stick(1, -1),
    duck: pressed(1, 6, 7, 13) || stick(1, 1),
    confirm: pressed(0),
    back: pressed(1),
    start: pressed(9),
    left: pressed(14) || stick(0, -1),
    right: pressed(15) || stick(0, 1),
  };
}

/** Plays with a gamepad: read at every image, only while one is connected. */
export function useGamepadControls(controls: GamepadControls) {
  const controlsRef = useRef(controls);
  controlsRef.current = controls;

  useEffect(() => {
    if (!navigator.getGamepads) return;
    let frame = 0;
    let previous = RELEASED;

    const poll = () => {
      const current = readGamepads();
      if (!current) {
        // Unplugged or out of battery in the middle of a run
        frame = 0;
        previous = RELEASED;
        controlsRef.current.onPause();
        return;
      }
      frame = requestAnimationFrame(poll);
      const before = previous;
      previous = current;
      const isNew = (key: keyof PadState) => current[key] && !before[key];
      const c = controlsRef.current;
      const engine = c.engineRef.current;

      if (before.jump && !current.jump) engine?.handleJumpUp();
      if (before.duck && !current.duck) engine?.handleDuckUp();
      if (!document.hasFocus()) return;

      if (c.modalOpen) {
        if (isNew('back')) c.onCloseModal();
        return;
      }
      switch (c.gameStateRef.current) {
        case 'TITLE_MENU':
          if (isNew('confirm') || isNew('start')) c.onStartRun();
          else if (isNew('right')) c.onChangeWorld(1);
          else if (isNew('left')) c.onChangeWorld(-1);
          break;
        case 'PLAYING':
          if (isNew('start')) c.onPause();
          else {
            if (isNew('jump')) engine?.handleJumpDown();
            if (isNew('duck')) engine?.handleDuckDown();
          }
          break;
        case 'PAUSED':
          if (isNew('confirm') || isNew('start')) c.onResume();
          else if (isNew('back')) c.onReturnLobby();
          break;
        case 'GAME_OVER':
          if (performance.now() - c.gameOverTimestampRef.current <= RESTART_DELAY_MS) break;
          if (isNew('confirm') || isNew('start')) c.onStartRun();
          else if (isNew('back')) c.onReturnLobby();
          break;
      }
    };
    const start = () => {
      if (frame === 0) frame = requestAnimationFrame(poll);
    };

    // A gamepad already connected is announced at its first button press
    window.addEventListener('gamepadconnected', start);
    return () => {
      window.removeEventListener('gamepadconnected', start);
      cancelAnimationFrame(frame);
    };
  }, []);
}
