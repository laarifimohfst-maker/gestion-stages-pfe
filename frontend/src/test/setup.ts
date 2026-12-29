import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { queryClient } from '../config/query';
import { session } from '../api/session';

configure({ asyncUtilTimeout: 5000 });
process.env.DEBUG_PRINT_LIMIT = '1000';

afterEach(() => {
  cleanup();
  session.clear();
  queryClient.clear();
  vi.restoreAllMocks();
});
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock;
Object.defineProperty(URL, 'createObjectURL', {
  writable: true,
  value: vi.fn(() => 'blob:private-test-document'),
});
Object.defineProperty(URL, 'revokeObjectURL', { writable: true, value: vi.fn() });
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};
