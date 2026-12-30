import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { createFakeContext } from './fakeCanvas';

// jsdom has neither canvas drawing nor pointer capture
HTMLCanvasElement.prototype.getContext = (() =>
  createFakeContext()) as unknown as HTMLCanvasElement['getContext'];
Element.prototype.setPointerCapture = () => {};

afterEach(() => cleanup());
