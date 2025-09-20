import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  sourcemap: true,
  clean: true,
  dts: false, // We'll generate .d.ts files separately with tsc
  external: [
    // Optional dependencies - these should not be bundled
    'newrelic',
    '@datadog/browser-logs',
    'prom-client',
    '@opentelemetry/api',
    '@opentelemetry/sdk-node',
    '@opentelemetry/auto-instrumentations-node',
    '@opentelemetry/exporter-jaeger',
    '@opentelemetry/exporter-otlp-http',
    '@opentelemetry/instrumentation',
    'winston',
    'winston-daily-rotate-file',
    
    // Node.js built-ins
    'crypto',
    'fs',
    'fs/promises',
    'path',
    'url',
    'events',
    'stream',
    'util',
    'os',
    'child_process',
    
    // Common dependencies that should be external
    'express',
    'inversify',
    'reflect-metadata',
  ],
  // Skip node_modules
  noExternal: [],
  // Don't bundle test files
  ignoreWatch: ['**/*.test.ts', '**/*.spec.ts', '**/test/**', '**/tests/**'],
});
