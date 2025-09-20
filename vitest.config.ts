import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        'coverage/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/vitest.setup.ts',
      ],
    },
    testTimeout: 10000,
    hookTimeout: 10000,
  },
  resolve: {
    alias: {
      '@egenomeai-libs/logger': resolve(__dirname, 'packages/logger/src'),
      '@egenomeai-libs/cache': resolve(__dirname, 'packages/cache/src'),
      '@egenomeai-libs/database': resolve(__dirname, 'packages/database/src'),
    },
  },
});
