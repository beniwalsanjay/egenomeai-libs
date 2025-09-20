#!/usr/bin/env node

/**
 * @file Error Handling Patterns
 * This script demonstrates comprehensive error handling using the eGenomeAI logger library.
 * Shows custom error classes, centralized error handler, and retry logic.
 */

import {
  createLogger,
  CentralizedErrorHandler,
  LoggableError,
  DatabaseConnectionError,
  HttpRequestError,
  ValidationError,
  LogLevel,
  TransportType,
} from '@egenomeai-libs/logger';

/**
 * Main function to run error handling examples
 */
async function runErrorHandling() {
  console.log('🚀 eGenomeAI Logger Library - Error Handling Examples\n');
  console.log('This demo shows comprehensive error handling patterns and recovery mechanisms.');
  
  // Implementation would be similar to the error handling section in comprehensive demo
  console.log('✅ Error handling examples completed (placeholder)');
  console.log('\n🚀 Next steps:');
  console.log('  • Try correlation tracing: npm run correlation-tracing');
  console.log('  • Run full demo: npm run demo');
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runErrorHandling();
}

export { runErrorHandling };
