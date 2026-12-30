import { act, render, screen } from '@testing-library/react';
import { Profiler } from 'react';
import { expect, it } from 'vitest';
import { createHudStore } from '../game/hud';
import { WORLDS } from '../game/worlds';
import { GameHud } from './GameHud';

it('shows live values and re-renders only when they visibly change', () => {
  const hud = createHudStore();
  const noop = () => {};
  let renders = 0;
  render(
    <Profiler id="hud" onRender={() => renders++}>
      <GameHud
        hud={hud}
        language="fr"
        mode="world"
        world={WORLDS[0]}
        highScore={90}
        activeModifiers={[]}
        muted={false}
        onPause={noop}
        onToggleMute={noop}
        onJumpStart={noop}
        onJumpEnd={noop}
        onDuckStart={noop}
        onSkipTutorial={() => {}}
        onDuckEnd={noop}
      />
    </Profiler>
  );

  act(() => hud.callbacks.onScoreChange(120, false));
  expect(screen.getByText('00120')).toBeTruthy();
  expect(screen.getByText('HI 00120')).toBeTruthy();

  act(() => hud.callbacks.onComboChange(2, 2, 1));
  expect(screen.getByText(/^×2 /)).toBeTruthy();

  renders = 0;
  for (let i = 0; i < 10; i++) {
    act(() => hud.callbacks.onComboChange(2, 2, 0.504 - i * 0.0008));
  }
  expect(renders).toBe(1);

  act(() => hud.callbacks.onComboChange(0, 2, 0));
  expect(screen.queryByText(/^×2 /)).toBeNull();
});
