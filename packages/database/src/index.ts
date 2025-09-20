/**
 * @file Enterprise Database Package for eGenome AI
 *
 * This package provides enterprise-level database management capabilities including:
 * - Database connection management with Knex.js integration
 * - Migration and schema management
 * - Connection pooling and health monitoring
 * - Transaction support with various isolation levels
 * - Query building and execution
 * - Performance monitoring and statistics
 * - Repository pattern implementation
 * - Database backup and restore
 */

// Core types and interfaces
export type {
  IDatabaseManager,
  IDatabaseFactory,
  IDatabaseMonitor,
  IRepository,
  IQueryBuilder,
  IMigration,
  ISeed,
  DatabaseConfig,
  DatabaseHealth,
  DatabaseStats,
  MigrationStatus,
  QueryResult,
  TransactionOptions,
  BackupOptions,
  RestoreOptions,
  TableSchema,
  ColumnDefinition,
  IndexDefinition,
  ForeignKeyDefinition,
  ConstraintDefinition,
  DatabaseError,
  DatabaseEvent,
  DatabaseMetrics,
  SlowQuery,
} from './types/database.types';

export {
  DatabaseType,
  ConnectionState,
  DatabaseErrorCode,
  IsolationLevel,
  PoolEventType,
} from './types/database.types';

// Core implementation
export { DatabaseManager } from './core/database.manager';

// Import types for internal use
import { DatabaseManager } from './core/database.manager';
import type {
  IDatabaseManager,
  DatabaseConfig,
  DatabaseHealth,
  MigrationStatus,
  IsolationLevel,
} from './types/database.types';

// Convenience functions for quick setup
let globalDatabaseManager: DatabaseManager | undefined;

/**
 * Create a database manager with the specified configuration
 */
export async function createDatabaseManager(config: DatabaseConfig): Promise<IDatabaseManager> {
  const manager = new DatabaseManager(config);
  await manager.initialize();
  return manager;
}

/**
 * Set global database manager
 */
export function setGlobalDatabaseManager(manager: DatabaseManager): void {
  globalDatabaseManager = manager;
}

/**
 * Get global database manager
 */
export function getGlobalDatabaseManager(): DatabaseManager {
  if (!globalDatabaseManager) {
    throw new Error('Global database manager not initialized. Call createDatabaseManager first.');
  }
  return globalDatabaseManager;
}

/**
 * Quick setup for PostgreSQL
 */
export async function setupPostgreSQL(config: {
  host?: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
}): Promise<IDatabaseManager> {
  const dbConfig: DatabaseConfig = {
    type: 'postgresql' as any,
    connection: {
      host: config.host || 'localhost',
      port: config.port || 5432,
      database: config.database,
      user: config.user,
      password: config.password,
      ssl: config.ssl || false,
    },
    pool: {
      min: 2,
      max: 10,
    },
  };

  const manager = await createDatabaseManager(dbConfig);
  setGlobalDatabaseManager(manager as DatabaseManager);
  return manager;
}

/**
 * Quick setup for MySQL
 */
export async function setupMySQL(config: {
  host?: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
}): Promise<IDatabaseManager> {
  const dbConfig: DatabaseConfig = {
    type: 'mysql' as any,
    connection: {
      host: config.host || 'localhost',
      port: config.port || 3306,
      database: config.database,
      user: config.user,
      password: config.password,
      ssl: config.ssl || false,
    },
    pool: {
      min: 2,
      max: 10,
    },
  };

  const manager = await createDatabaseManager(dbConfig);
  setGlobalDatabaseManager(manager as DatabaseManager);
  return manager;
}

/**
 * Quick setup for SQLite
 */
export async function setupSQLite(config: { filename: string }): Promise<IDatabaseManager> {
  const dbConfig: DatabaseConfig = {
    type: 'sqlite' as any,
    connection: {
      filename: config.filename,
      database: config.filename,
    },
    useNullAsDefault: true,
  };

  const manager = await createDatabaseManager(dbConfig);
  setGlobalDatabaseManager(manager as DatabaseManager);
  return manager;
}

/**
 * Environment-based database setup
 */
export async function setupFromEnvironment(): Promise<IDatabaseManager> {
  const dbType = process.env.DB_TYPE || 'postgresql';

  const baseConfig = {
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'egenome',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true',
  };

  switch (dbType.toLowerCase()) {
    case 'postgresql':
    case 'postgres':
      return setupPostgreSQL({
        ...baseConfig,
        port: parseInt(process.env.DB_PORT || '5432'),
      });

    case 'mysql':
      return setupMySQL({
        ...baseConfig,
        port: parseInt(process.env.DB_PORT || '3306'),
      });

    case 'sqlite':
      return setupSQLite({
        filename: process.env.DB_FILENAME || './database.sqlite',
      });

    default:
      throw new Error(`Unsupported database type: ${dbType}`);
  }
}

/**
 * Database connection decorator for dependency injection
 */
export function withDatabase(_target: any, _propertyKey: string, _parameterIndex: number): void {
  // Implementation would depend on the DI framework being used
  // This is a placeholder for future implementation
}

/**
 * Transaction decorator for automatic transaction management
 */
export function transactional(isolationLevel?: IsolationLevel) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const manager = getGlobalDatabaseManager();

      return manager.transaction(
        async trx => {
          // Replace the database manager's knex instance with the transaction
          const originalKnex = manager.getKnex();
          (manager as any).knex = trx;

          try {
            const result = await originalMethod.apply(this, args);
            return result;
          } finally {
            // Restore the original knex instance
            (manager as any).knex = originalKnex;
          }
        },
        { isolationLevel }
      );
    };
  };
}

/**
 * Utility for database health monitoring
 */
export class DatabaseHealthMonitor {
  private interval?: NodeJS.Timeout;

  constructor(
    private readonly manager: IDatabaseManager,
    private readonly intervalMs: number = 30000
  ) {}

  start(callback: (health: DatabaseHealth) => void): void {
    this.interval = setInterval(async () => {
      try {
        const health = await this.manager.healthCheck();
        callback(health);
      } catch (error) {
        callback({
          isHealthy: false,
          connectionState: 'error' as any,
          error: error as any,
        });
      }
    }, this.intervalMs);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }
}

/**
 * Utility for migration management
 */
export class MigrationManager {
  constructor(private readonly manager: IDatabaseManager) {}

  async runPendingMigrations(): Promise<void> {
    await this.manager.migrate();
  }

  async rollbackLastBatch(): Promise<void> {
    await this.manager.rollback();
  }

  async getStatus(): Promise<MigrationStatus[]> {
    return this.manager.getMigrationStatus();
  }

  async seedDatabase(): Promise<void> {
    await this.manager.seed();
  }
}

/**
 * Cleanup function for graceful shutdown
 */
export async function cleanup(): Promise<void> {
  if (globalDatabaseManager) {
    await globalDatabaseManager.close();
    globalDatabaseManager = undefined;
  }
}

// Process cleanup handlers
if (typeof process !== 'undefined') {
  process.on('SIGINT', () => {
    cleanup().then(() => process.exit(0));
  });

  process.on('SIGTERM', () => {
    cleanup().then(() => process.exit(0));
  });
}

// Re-export Knex types for convenience
export type { Knex } from 'knex';

// Dependency injection exports
export * from './inversify';
