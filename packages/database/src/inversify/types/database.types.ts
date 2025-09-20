/**
 * @file Database Package DI Types
 * 
 * Type definitions for dependency injection in the database package.
 */

// Database service type identifiers
export const DATABASE_TYPES = {
  // Core services
  IDatabaseManager: Symbol.for('IDatabaseManager'),
  DatabaseManager: Symbol.for('DatabaseManager'),
  
  // Utility services
  DatabaseHealthMonitor: Symbol.for('DatabaseHealthMonitor'),
  MigrationManager: Symbol.for('MigrationManager'),
  
  // Factory services
  IDatabaseFactory: Symbol.for('IDatabaseFactory'),
  
  // Configuration
  DatabaseConfig: Symbol.for('DatabaseConfig'),
} as const;

export type DatabaseServiceTypes = typeof DATABASE_TYPES;
