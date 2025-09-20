import 'reflect-metadata';

// Global test setup for database package
beforeEach(() => {
  // Reset any global state
  vi.clearAllMocks();
});

afterEach(() => {
  // Cleanup after each test
  vi.restoreAllMocks();
});
