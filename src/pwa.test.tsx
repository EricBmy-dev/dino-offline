import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import App from './App';
import { startPwa } from './pwa';

it('offers to install the game when the browser allows it, once', () => {
  startPwa();
  render(<App />);
  expect(screen.queryAllByRole('button', { name: 'Installer' })).toHaveLength(0);

  const prompt = vi.fn(async () => {});
  act(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }));
  });
  fireEvent.click(screen.getAllByRole('button', { name: 'Installer' })[0]);
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(screen.queryAllByRole('button', { name: 'Installer' })).toHaveLength(0);
});
