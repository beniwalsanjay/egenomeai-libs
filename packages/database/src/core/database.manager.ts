import { EventEmitter } from 'events';
import { injectable } from 'inversify';
import 'reflect-metadata';

import  {
  IDatabaseManager,
  DatabaseConfig,
  DatabaseHealth,
  DatabaseStats,
  MigrationStatus,
  QueryResult,
  TransactionOptions,
  DatabaseError,
  BackupOptions,
  RestoreOptions,
  ConnectionState,
  DatabaseErrorCode,
  DatabaseType,
} from '../types/database.types';

// Dynamic import type for Knex (optional dependency)
type KnexInstance = any;
type KnexConfig = any;
type KnexTransaction = any;

/**
 * Enterprise database manager implementation with Knex integration
 * Features:
 * - Connection pooling and management
 * - Health monitoring
 * - Migration management
 * - Transaction support
 * - Query execution and monitoring
 * - Backup and restore
 * - Performance metrics
 */
@injectable()
export class DatabaseManager extends EventEmitter implements IDatabaseManager {
  private knex?: KnexInstance;
  private readonly config: DatabaseConfig;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private lastPing?: Date;
  private queryStats = {
    total: 0,
    successful: 0,
    failed: 0,
    totalExecutionTime: 0,
  };
  private transactionStats = {
    active: 0,
    committed: 0,
    rolledBack: 0,
  };

  constructor(config: DatabaseConfig) {
    super();
    this.config = this.validateAndNormalizeConfig(config);
  }

  /**
   * Validate and normalize database configuration
   */
  private validateAndNormalizeConfig(config: DatabaseConfig): DatabaseConfig {
    if (!config.connection.database && config.type !== DatabaseType.SQLITE) {
      throw this.createDatabaseError(
        'Database name is required',
        DatabaseErrorCode.CONFIGURATION_ERROR
      );
    }

    return {
      ...config,
      pool: {
        min: 2,
        max: 10,
        createTimeoutMillis: 30000,
        acquireTimeoutMillis: 30000,
        idleTimeoutMillis: 300000,
        reapIntervalMillis: 1000,
        createRetryIntervalMillis: 200,
        ...config.pool,
      },
      migrations: {
        tableName: 'knex_migrations',
        directory: './migrations',
        extension: 'ts',
        loadExtensions: ['.ts', '.js'],
        ...config.migrations,
      },
      seeds: {
        directory: './seeds',
        loadExtensions: ['.ts', '.js'],
        ...config.seeds,
      },
      useNullAsDefault: config.useNullAsDefault ?? true,
    };
  }

  /**
   * Create a database error
   */
  private createDatabaseError(
    message: string,
    code: DatabaseErrorCode,
    originalError?: Error
  ): DatabaseError {
    const error = new Error(message) as DatabaseError;
    error.name = 'DatabaseError';
    error.code = code;

    if (originalError) {
      error.stack = originalError.stack;
      // Copy database-specific error properties
      Object.assign(error, originalError);
    }

    return error;
  }

  /**
   * Get Knex configuration
   */
  private getKnexConfig(): KnexConfig {
    const baseConfig: KnexConfig = {
      client: this.getKnexClient(),
      connection: this.config.connection,
      pool: this.config.pool,
      migrations: this.config.migrations,
      seeds: this.config.seeds,
      useNullAsDefault: this.config.useNullAsDefault,
      debug: this.config.debug,
      log: this.config.log,
      ...this.config.knexConfig,
    };

    // Handle SQLite specific configuration
    if (this.config.type === DatabaseType.SQLITE) {
      baseConfig.connection = {
        filename: this.config.connection.filename || this.config.connection.database,
      };
    }

    return baseConfig;
  }

  /**
   * Get Knex client name based on database type
   */
  private getKnexClient(): string {
    switch (this.config.type) {
      case DatabaseType.POSTGRESQL:
        return 'pg';
      case DatabaseType.MYSQL:
        return 'mysql2';
      case DatabaseType.SQLITE:
        return 'better-sqlite3';
      case DatabaseType.MSSQL:
        return 'mssql';
      case DatabaseType.ORACLE:
        return 'oracledb';
      default:
        throw this.createDatabaseError(
          `Unsupported database type: ${this.config.type}`,
          DatabaseErrorCode.CONFIGURATION_ERROR
        );
    }
  }

  /**
   * Initialize database connection
   */
  async initialize(): Promise<void> {
    if (this.connectionState === ConnectionState.CONNECTED) {
      return;
    }

    this.connectionState = ConnectionState.CONNECTING;
    this.emit('connecting');

    try {
      // Try to import Knex dynamically
      const knexModule = await import('knex');
      const knex = knexModule.default || knexModule;

      const config = this.getKnexConfig();
      this.knex = knex(config);

      // Set up event handlers
      this.setupEventHandlers();

      // Test the connection
      await this.testConnection();

      this.connectionState = ConnectionState.CONNECTED;
      this.lastPing = new Date();
      this.emit('connected');
    } catch (error) {
      this.connectionState = ConnectionState.ERROR;
      const dbError = this.createDatabaseError(
        'Failed to initialize database connection',
        DatabaseErrorCode.CONNECTION_ERROR,
        error as Error
      );
      this.emit('error', dbError);
      throw dbError;
    }
  }

  /**
   * Setup event handlers for Knex
   */
  private setupEventHandlers(): void {
    if (!this.knex) return;

    // Query event handlers
    this.knex.on('query', (queryData: any) => {
      this.emit('query', queryData);
    });

    this.knex.on('query-response', (response: any, queryData: any) => {
      this.queryStats.total++;
      this.queryStats.successful++;
      this.queryStats.totalExecutionTime += queryData.duration || 0;
      this.emit('query-response', { response, queryData });
    });

    this.knex.on('query-error', (error: Error, queryData: any) => {
      this.queryStats.total++;
      this.queryStats.failed++;
      this.emit('query-error', { error, queryData });
    });

    // Connection pool events
    this.knex.on('pool:acquire', (connection: any) => {
      this.emit('pool:acquire', connection);
    });

    this.knex.on('pool:release', (connection: any) => {
      this.emit('pool:release', connection);
    });

    this.knex.on('pool:error', (error: Error) => {
      this.emit('pool:error', error);
    });
  }

  /**
   * Get Knex instance
   */
  getKnex(): KnexInstance {
    if (!this.knex) {
      throw this.createDatabaseError(
        'Database not initialized',
        DatabaseErrorCode.CONNECTION_ERROR
      );
    }
    return this.knex;
  }

  /**
   * Test database connection
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.knex) {
        throw new Error('Knex instance not available');
      }

      const startTime = Date.now();
      await this.knex.raw('SELECT 1');
      const responseTime = Date.now() - startTime;

      this.lastPing = new Date();
      this.emit('ping', { responseTime });

      return true;
    } catch (error) {
      throw this.createDatabaseError(
        'Connection test failed',
        DatabaseErrorCode.CONNECTION_ERROR,
        error as Error
      );
    }
  }

  /**
   * Check database health
   */
  async healthCheck(): Promise<DatabaseHealth> {
    const health: DatabaseHealth = {
      isHealthy: false,
      connectionState: this.connectionState,
      lastPing: this.lastPing,
    };

    try {
      if (this.connectionState !== ConnectionState.CONNECTED) {
        health.error = this.createDatabaseError(
          'Database not connected',
          DatabaseErrorCode.CONNECTION_ERROR
        );
        return health;
      }

      const startTime = Date.now();
      await this.testConnection();
      health.responseTime = Date.now() - startTime;
      health.isHealthy = true;

      // Get additional metadata
      health.metadata = await this.getHealthMetadata();
    } catch (error) {
      health.error = error as DatabaseError;
      health.isHealthy = false;
    }

    return health;
  }

  /**
   * Get health metadata
   */
  private async getHealthMetadata(): Promise<any> {
    try {
      const metadata: any = {};

      // Get database version
      switch (this.config.type) {
        case DatabaseType.POSTGRESQL: {
          const pgVersion = await this.knex.raw('SELECT version()');
          metadata.version = pgVersion.rows[0].version;
          break;
        }
        case DatabaseType.MYSQL: {
          const mysqlVersion = await this.knex.raw('SELECT VERSION()');
          metadata.version = mysqlVersion[0][0]['VERSION()'];
          break;
        }
        case DatabaseType.SQLITE: {
          const sqliteVersion = await this.knex.raw('SELECT sqlite_version()');
          metadata.version = sqliteVersion[0]['sqlite_version()'];
          break;
        }
      }

      // Get connection pool stats
      if (this.knex.client && this.knex.client.pool) {
        const {pool} = this.knex.client;
        metadata.connections = {
          active: pool.numUsed(),
          idle: pool.numFree(),
          total: pool.numUsed() + pool.numFree(),
        };
      }

      return metadata;
    } catch (error) {
      return { error: (error as Error).message };
    }
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<DatabaseStats> {
    const stats: DatabaseStats = {
      connectionPool: {
        size: 0,
        used: 0,
        waiting: 0,
        min: this.config.pool?.min || 0,
        max: this.config.pool?.max || 0,
      },
      queries: {
        total: this.queryStats.total,
        successful: this.queryStats.successful,
        failed: this.queryStats.failed,
        averageExecutionTime:
          this.queryStats.total > 0
            ? this.queryStats.totalExecutionTime / this.queryStats.total
            : 0,
      },
      transactions: {
        active: this.transactionStats.active,
        committed: this.transactionStats.committed,
        rolledBack: this.transactionStats.rolledBack,
      },
      lastUpdated: new Date(),
    };

    // Get current pool stats
    if (this.knex?.client?.pool) {
      const {pool} = this.knex.client;
      stats.connectionPool.size = pool.numUsed() + pool.numFree();
      stats.connectionPool.used = pool.numUsed();
      stats.connectionPool.waiting = pool.numPendingCreates();
    }

    return stats;
  }

  /**
   * Run migrations
   */
  async migrate(): Promise<void> {
    try {
      if (!this.knex) {
        throw new Error('Database not initialized');
      }

      const [batchNo, migrations] = await this.knex.migrate.latest();

      this.emit('migration:completed', { batchNo, migrations });

      if (migrations.length === 0) {
        console.log('No pending migrations');
      } else {
        console.log(`Migrated ${migrations.length} files in batch ${batchNo}`);
        migrations.forEach((migration: string) => {
          console.log(`- ${migration}`);
        });
      }
    } catch (error) {
      const migrationError = this.createDatabaseError(
        'Migration failed',
        DatabaseErrorCode.MIGRATION_ERROR,
        error as Error
      );
      this.emit('migration:error', migrationError);
      throw migrationError;
    }
  }

  /**
   * Rollback migrations
   */
  async rollback(): Promise<void> {
    try {
      if (!this.knex) {
        throw new Error('Database not initialized');
      }

      const [batchNo, migrations] = await this.knex.migrate.rollback();

      this.emit('migration:rollback', { batchNo, migrations });

      if (migrations.length === 0) {
        console.log('No migrations to rollback');
      } else {
        console.log(`Rolled back ${migrations.length} files from batch ${batchNo}`);
        migrations.forEach((migration: string) => {
          console.log(`- ${migration}`);
        });
      }
    } catch (error) {
      const rollbackError = this.createDatabaseError(
        'Migration rollback failed',
        DatabaseErrorCode.MIGRATION_ERROR,
        error as Error
      );
      this.emit('migration:rollback-error', rollbackError);
      throw rollbackError;
    }
  }

  /**
   * Get migration status
   */
  async getMigrationStatus(): Promise<MigrationStatus[]> {
    try {
      if (!this.knex) {
        throw new Error('Database not initialized');
      }

      const completed = await this.knex.migrate.list();

      return completed[1].map((migration: any) => ({
        name: migration,
        batch: 0, // Knex doesn't provide batch info in list
        migrationTime: new Date(), // Would need to query migration table for actual time
      }));
    } catch (error) {
      throw this.createDatabaseError(
        'Failed to get migration status',
        DatabaseErrorCode.MIGRATION_ERROR,
        error as Error
      );
    }
  }

  /**
   * Run seeds
   */
  async seed(): Promise<void> {
    try {
      if (!this.knex) {
        throw new Error('Database not initialized');
      }

      const [seedFiles] = await this.knex.seed.run();

      this.emit('seed:completed', { seedFiles });

      if (seedFiles.length === 0) {
        console.log('No seed files to run');
      } else {
        console.log(`Ran ${seedFiles.length} seed files`);
        seedFiles.forEach((seedFile: string) => {
          console.log(`- ${seedFile}`);
        });
      }
    } catch (error) {
      const seedError = this.createDatabaseError(
        'Seeding failed',
        DatabaseErrorCode.MIGRATION_ERROR,
        error as Error
      );
      this.emit('seed:error', seedError);
      throw seedError;
    }
  }

  /**
   * Execute raw query
   */
  async raw(query: string, bindings?: any[]): Promise<QueryResult> {
    const startTime = Date.now();

    try {
      if (!this.knex) {
        throw new Error('Database not initialized');
      }

      const result = await this.knex.raw(query, bindings);
      const executionTime = Date.now() - startTime;

      this.queryStats.total++;
      this.queryStats.successful++;
      this.queryStats.totalExecutionTime += executionTime;

      return {
        success: true,
        data: result.rows || result,
        rowCount: Array.isArray(result.rows) ? result.rows.length : result.rowCount,
        executionTime,
        query,
        bindings,
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;

      this.queryStats.total++;
      this.queryStats.failed++;

      const queryError = this.createDatabaseError(
        'Query execution failed',
        DatabaseErrorCode.QUERY_ERROR,
        error as Error
      );

      return {
        success: false,
        executionTime,
        query,
        bindings,
        error: queryError,
      };
    }
  }

  /**
   * Start transaction
   */
  async transaction<T>(
    callback: (trx: KnexTransaction) => Promise<T>,
    options?: TransactionOptions
  ): Promise<T> {
    if (!this.knex) {
      throw this.createDatabaseError(
        'Database not initialized',
        DatabaseErrorCode.CONNECTION_ERROR
      );
    }

    this.transactionStats.active++;

    try {
      const result = await this.knex.transaction(async (trx: KnexTransaction) => {
        // Set transaction options
        if (options?.isolationLevel) {
          await trx.raw(`SET TRANSACTION ISOLATION LEVEL ${options.isolationLevel}`);
        }

        if (options?.readOnly) {
          await trx.raw('SET TRANSACTION READ ONLY');
        }

        if (options?.timeout) {
          // Set timeout if supported by the database
          switch (this.config.type) {
            case DatabaseType.POSTGRESQL:
              await trx.raw(`SET statement_timeout = ${options.timeout}`);
              break;
            case DatabaseType.MYSQL:
              await trx.raw(
                `SET SESSION innodb_lock_wait_timeout = ${Math.floor(options.timeout / 1000)}`
              );
              break;
          }
        }

        return callback(trx);
      });

      this.transactionStats.active--;
      this.transactionStats.committed++;

      this.emit('transaction:committed');

      return result;
    } catch (error) {
      this.transactionStats.active--;
      this.transactionStats.rolledBack++;

      this.emit('transaction:rolled-back', error);

      throw this.createDatabaseError(
        'Transaction failed',
        DatabaseErrorCode.TRANSACTION_ERROR,
        error as Error
      );
    }
  }

  /**
   * Create backup
   */
  async backup(_options: BackupOptions = {}): Promise<string> {
    // Backup implementation would depend on the database type
    // This is a simplified implementation
    throw this.createDatabaseError(
      'Backup functionality not implemented',
      DatabaseErrorCode.CONFIGURATION_ERROR
    );
  }

  /**
   * Restore from backup
   */
  async restore(backupPath: string, _options: RestoreOptions = {}): Promise<void> {
    // Restore implementation would depend on the database type
    // This is a simplified implementation
    throw this.createDatabaseError(
      'Restore functionality not implemented',
      DatabaseErrorCode.CONFIGURATION_ERROR
    );
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.knex) {
      try {
        await this.knex.destroy();
        this.connectionState = ConnectionState.DISCONNECTED;
        this.emit('disconnected');
      } catch (error) {
        this.emit('error', error);
        throw this.createDatabaseError(
          'Failed to close database connection',
          DatabaseErrorCode.CONNECTION_ERROR,
          error as Error
        );
      } finally {
        this.knex = undefined;
        this.removeAllListeners();
      }
    }
  }

  /**
   * Get connection state
   */
  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.queryStats = {
      total: 0,
      successful: 0,
      failed: 0,
      totalExecutionTime: 0,
    };

    this.transactionStats = {
      active: 0,
      committed: 0,
      rolledBack: 0,
    };
  }
}
