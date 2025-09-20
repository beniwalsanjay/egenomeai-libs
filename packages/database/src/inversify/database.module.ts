/**
 * @file Database Container Module
 * 
 * Consolidated ContainerModule for database package that can be imported
 * and loaded directly with all bindings intact for distributed systems.
 */

import { ContainerModule, type interfaces } from 'inversify';
import { DATABASE_TYPES } from './types/database.types';
import { DatabaseManager } from '../core/database.manager';
import { DatabaseHealthMonitor, MigrationManager } from '../index';
import type { 
  IDatabaseManager,
  DatabaseConfig
} from '../types/database.types';

/**
 * Database container module with all bindings
 */
export const databaseContainerModule = new ContainerModule((bind: interfaces.Bind) => {
  // Core database manager bindings
  bind<IDatabaseManager>(DATABASE_TYPES.IDatabaseManager).to(DatabaseManager).inSingletonScope();
  bind<DatabaseManager>(DATABASE_TYPES.DatabaseManager).to(DatabaseManager).inSingletonScope();
  
  // Utility service bindings
  bind<DatabaseHealthMonitor>(DATABASE_TYPES.DatabaseHealthMonitor).to(DatabaseHealthMonitor).inTransientScope();
  bind<MigrationManager>(DATABASE_TYPES.MigrationManager).to(MigrationManager).inTransientScope();
  
  // Configuration binding - can be overridden by consumer
  bind<DatabaseConfig>(DATABASE_TYPES.DatabaseConfig)
    .toDynamicValue((_context: interfaces.Context) => {
      // Default configuration - should be overridden by the consuming application
      return {
        type: (process.env.DB_TYPE as any) || 'postgresql',
        connection: {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432'),
          database: process.env.DB_NAME || 'egenome',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || '',
          ssl: process.env.DB_SSL === 'true',
        },
        pool: {
          min: parseInt(process.env.DB_POOL_MIN || '2'),
          max: parseInt(process.env.DB_POOL_MAX || '10'),
        },
        useNullAsDefault: (process.env.DB_TYPE as any) === 'sqlite',
      };
    })
    .inSingletonScope();
});
