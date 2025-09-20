import 'reflect-metadata';

// Global test setup for cache package
beforeEach(() => {
  // Reset any global state
  vi.clearAllMocks();
});

afterEach(() => {
  // Cleanup after each test
  vi.restoreAllMocks();
});
