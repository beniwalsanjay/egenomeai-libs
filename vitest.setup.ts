import 'reflect-metadata';
import { beforeEach, vi } from 'vitest';

// Set test environment
process.env.NODE_ENV = 'test';

// Global test setup
beforeEach(() => {
  // Reset any global state between tests
  vi.clearAllMocks?.();
});

// Set up global test environment with minimal console suppression for cleaner output
global.console = {
  ...console,
  // Keep info/debug during integration tests to show our feature demonstrations
  log: console.log,
  debug: console.debug,
  info: console.info,
  warn: console.warn,
  error: console.error,
};
