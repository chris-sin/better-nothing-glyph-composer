/** Fills in what jsdom lacks, for every unit test. Real audio and video are covered by `e2e/`. */
import '@testing-library/jest-dom';
import { vi } from 'vitest';

URL.createObjectURL ??= vi.fn(() => 'blob:http://localhost/test');
URL.revokeObjectURL ??= vi.fn();
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.matchMedia ??= (query) =>
  Object.assign(new EventTarget(), {
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {}
  });
