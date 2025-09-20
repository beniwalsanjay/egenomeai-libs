/**
 * Core database types and interfaces for eGenome AI enterprise database system
 */

import type { Knex } from 'knex';

/**
 * Supported database types
 */
export enum DatabaseType {
  POSTGRESQL = 'postgresql',
  MYSQL = 'mysql',
  SQLITE = 'sqlite',
  MSSQL = 'mssql',
  ORACLE = 'oracle',
}

/**
 * Database connection configuration
 */
export interface DatabaseConfig {
  /** Database type */
  type: DatabaseType;
  /** Connection parameters */
  connection: {
    host?: string;
    port?: number;
    database: string;
    user?: string;
    password?: string;
    filename?: string; // For SQLite
    ssl?: boolean | { rejectUnauthorized?: boolean; cert?: string; key?: string; ca?: string }; // SSL configuration
    charset?: string;
    timezone?: string;
  };
  /** Connection pool settings */
  pool?: {
    min?: number;
    max?: number;
    createTimeoutMillis?: number;
    acquireTimeoutMillis?: number;
    idleTimeoutMillis?: number;
    reapIntervalMillis?: number;
    createRetryIntervalMillis?: number;
  };
  /** Migration settings */
  migrations?: {
    tableName?: string;
    directory?: string;
    extension?: string;
    loadExtensions?: string[];
    schemaName?: string;
    disableTransactions?: boolean;
  };
  /** Seed settings */
  seeds?: {
    directory?: string;
    loadExtensions?: string[];
  };
  /** Debug settings */
  debug?: boolean;
  /** Logging */
  log?: {
    warn?: (message: string) => void;
    error?: (message: string) => void;
    deprecate?: (message: string) => void;
    debug?: (message: string) => void;
  };
  /** Use null as default for nullable columns */
  useNullAsDefault?: boolean;
  /** Additional Knex configuration */
  knexConfig?: Partial<Knex.Config>;
}

/**
 * Database connection state
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
  RECONNECTING = 'reconnecting',
}

/**
 * Database health check result
 */
export interface DatabaseHealth {
  isHealthy: boolean;
  connectionState: ConnectionState;
  lastPing?: Date;
  responseTime?: number;
  error?: Error;
  metadata?: {
    version?: string;
    uptime?: number;
    connections?: {
      active: number;
      idle: number;
      total: number;
    };
  };
}

/**
 * Migration status
 */
export interface MigrationStatus {
  name: string;
  batch: number;
  migrationTime: Date;
}

/**
 * Database statistics
 */
export interface DatabaseStats {
  connectionPool: {
    size: number;
    used: number;
    waiting: number;
    min: number;
    max: number;
  };
  queries: {
    total: number;
    successful: number;
    failed: number;
    averageExecutionTime: number;
  };
  transactions: {
    active: number;
    committed: number;
    rolledBack: number;
  };
  lastUpdated: Date;
}

/**
 * Query execution result
 */
export interface QueryResult<T = unknown> {
  success: boolean;
  data?: T;
  rowCount?: number;
  executionTime: number;
  query?: string;
  bindings?: unknown[];
  error?: DatabaseError;
}

/**
 * Database error types
 */
export enum DatabaseErrorCode {
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  QUERY_ERROR = 'QUERY_ERROR',
  TRANSACTION_ERROR = 'TRANSACTION_ERROR',
  MIGRATION_ERROR = 'MIGRATION_ERROR',
  CONSTRAINT_VIOLATION = 'CONSTRAINT_VIOLATION',
  DUPLICATE_KEY = 'DUPLICATE_KEY',
  FOREIGN_KEY_VIOLATION = 'FOREIGN_KEY_VIOLATION',
  NOT_NULL_VIOLATION = 'NOT_NULL_VIOLATION',
  CHECK_VIOLATION = 'CHECK_VIOLATION',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  DEADLOCK_ERROR = 'DEADLOCK_ERROR',
  SERIALIZATION_ERROR = 'SERIALIZATION_ERROR',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * Database error interface
 */
export interface DatabaseError extends Error {
  code: DatabaseErrorCode;
  sqlState?: string;
  severity?: string;
  detail?: string;
  hint?: string;
  position?: number;
  internalPosition?: number;
  internalQuery?: string;
  where?: string;
  schema?: string;
  table?: string;
  column?: string;
  dataType?: string;
  constraint?: string;
}

/**
 * Transaction isolation levels
 */
export enum IsolationLevel {
  READ_UNCOMMITTED = 'read uncommitted',
  READ_COMMITTED = 'read committed',
  REPEATABLE_READ = 'repeatable read',
  SERIALIZABLE = 'serializable',
}

/**
 * Transaction options
 */
export interface TransactionOptions {
  isolationLevel?: IsolationLevel;
  readOnly?: boolean;
  timeout?: number;
}

/**
 * Repository base interface
 */
export interface IRepository<T, K = string | number> {
  /** Find entity by ID */
  findById(id: K): Promise<T | null>;

  /** Find entities by criteria */
  findBy(criteria: Partial<T>): Promise<T[]>;

  /** Find one entity by criteria */
  findOneBy(criteria: Partial<T>): Promise<T | null>;

  /** Get all entities */
  findAll(): Promise<T[]>;

  /** Create new entity */
  create(entity: Omit<T, 'id'>): Promise<T>;

  /** Update entity */
  update(id: K, updates: Partial<T>): Promise<T>;

  /** Delete entity */
  delete(id: K): Promise<boolean>;

  /** Check if entity exists */
  exists(id: K): Promise<boolean>;

  /** Count entities */
  count(criteria?: Partial<T>): Promise<number>;

  /** Batch operations */
  createMany(entities: Omit<T, 'id'>[]): Promise<T[]>;
  updateMany(criteria: Partial<T>, updates: Partial<T>): Promise<number>;
  deleteMany(criteria: Partial<T>): Promise<number>;
}

/**
 * Query builder interface
 */
export interface IQueryBuilder<T> {
  /** Select columns */
  select(columns?: string[]): IQueryBuilder<T>;

  /** Where conditions */
  where(column: string, operator: string, value: any): IQueryBuilder<T>;
  where(column: string, value: any): IQueryBuilder<T>;
  where(conditions: Partial<T>): IQueryBuilder<T>;

  /** Where in conditions */
  whereIn(column: string, values: any[]): IQueryBuilder<T>;

  /** Where not conditions */
  whereNot(column: string, value: any): IQueryBuilder<T>;

  /** Or where conditions */
  orWhere(column: string, operator: string, value: any): IQueryBuilder<T>;
  orWhere(column: string, value: any): IQueryBuilder<T>;

  /** Join tables */
  join(table: string, first: string, operator: string, second: string): IQueryBuilder<T>;
  leftJoin(table: string, first: string, operator: string, second: string): IQueryBuilder<T>;
  innerJoin(table: string, first: string, operator: string, second: string): IQueryBuilder<T>;

  /** Order by */
  orderBy(column: string, direction?: 'asc' | 'desc'): IQueryBuilder<T>;

  /** Group by */
  groupBy(columns: string[]): IQueryBuilder<T>;

  /** Having conditions */
  having(column: string, operator: string, value: any): IQueryBuilder<T>;

  /** Limit and offset */
  limit(count: number): IQueryBuilder<T>;
  offset(count: number): IQueryBuilder<T>;

  /** Execute query */
  execute(): Promise<T[]>;
  first(): Promise<T | null>;
  count(): Promise<number>;

  /** Get raw Knex query */
  toKnex(): Knex.QueryBuilder;
}

/**
 * Database manager interface
 */
export interface IDatabaseManager {
  /** Initialize database connection */
  initialize(): Promise<void>;

  /** Get Knex instance */
  getKnex(): Knex;

  /** Check database health */
  healthCheck(): Promise<DatabaseHealth>;

  /** Get database statistics */
  getStats(): Promise<DatabaseStats>;

  /** Run migrations */
  migrate(): Promise<void>;

  /** Rollback migrations */
  rollback(): Promise<void>;

  /** Get migration status */
  getMigrationStatus(): Promise<MigrationStatus[]>;

  /** Run seeds */
  seed(): Promise<void>;

  /** Execute raw query */
  raw(query: string, bindings?: any[]): Promise<QueryResult>;

  /** Start transaction */
  transaction<T>(
    callback: (trx: Knex.Transaction) => Promise<T>,
    options?: TransactionOptions
  ): Promise<T>;

  /** Close connection */
  close(): Promise<void>;

  /** Test connection */
  testConnection(): Promise<boolean>;

  /** Create backup */
  backup(options?: BackupOptions): Promise<string>;

  /** Restore from backup */
  restore(backupPath: string, options?: RestoreOptions): Promise<void>;
}

/**
 * Backup options
 */
export interface BackupOptions {
  /** Backup file path */
  filePath?: string;

  /** Include data */
  includeData?: boolean;

  /** Include schema */
  includeSchema?: boolean;

  /** Compression */
  compress?: boolean;

  /** Tables to include/exclude */
  tables?: {
    include?: string[];
    exclude?: string[];
  };
}

/**
 * Restore options
 */
export interface RestoreOptions {
  /** Drop existing tables */
  dropExisting?: boolean;

  /** Create database if not exists */
  createDatabase?: boolean;

  /** Tables to restore */
  tables?: string[];
}

/**
 * Connection pool event types
 */
export enum PoolEventType {
  ACQUIRE = 'acquire',
  CREATE = 'create',
  DESTROY = 'destroy',
  RELEASE = 'release',
  ERROR = 'error',
  TIMEOUT = 'timeout',
}

/**
 * Database event interface
 */
export interface DatabaseEvent {
  type: PoolEventType;
  timestamp: Date;
  connectionId?: string;
  error?: Error;
  metadata?: Record<string, any>;
}

/**
 * Schema definition for migrations
 */
export interface TableSchema {
  name: string;
  columns: ColumnDefinition[];
  indexes?: IndexDefinition[];
  foreignKeys?: ForeignKeyDefinition[];
  constraints?: ConstraintDefinition[];
}

/**
 * Column definition
 */
export interface ColumnDefinition {
  name: string;
  type: string;
  nullable?: boolean;
  defaultValue?: any;
  autoIncrement?: boolean;
  primary?: boolean;
  unique?: boolean;
  length?: number;
  precision?: number;
  scale?: number;
  comment?: string;
}

/**
 * Index definition
 */
export interface IndexDefinition {
  name: string;
  columns: string[];
  unique?: boolean;
  type?: 'btree' | 'hash' | 'gin' | 'gist';
}

/**
 * Foreign key definition
 */
export interface ForeignKeyDefinition {
  name: string;
  column: string;
  references: {
    table: string;
    column: string;
  };
  onUpdate?: 'cascade' | 'restrict' | 'set null' | 'set default';
  onDelete?: 'cascade' | 'restrict' | 'set null' | 'set default';
}

/**
 * Constraint definition
 */
export interface ConstraintDefinition {
  name: string;
  type: 'check' | 'unique' | 'exclude';
  definition: string;
}

/**
 * Migration interface
 */
export interface IMigration {
  /** Migration name */
  name: string;

  /** Run migration */
  up(knex: Knex): Promise<void>;

  /** Rollback migration */
  down(knex: Knex): Promise<void>;
}

/**
 * Seed interface
 */
export interface ISeed {
  /** Seed name */
  name: string;

  /** Run seed */
  run(knex: Knex): Promise<void>;
}

/**
 * Database factory interface
 */
export interface IDatabaseFactory {
  /** Create database manager */
  createManager(config: DatabaseConfig): Promise<IDatabaseManager>;

  /** Create repository */
  createRepository<T, K = string | number>(
    tableName: string,
    manager: IDatabaseManager
  ): IRepository<T, K>;

  /** Create query builder */
  createQueryBuilder<T>(tableName: string, manager: IDatabaseManager): IQueryBuilder<T>;
}

/**
 * Database monitoring interface
 */
export interface IDatabaseMonitor {
  /** Start monitoring */
  start(): void;

  /** Stop monitoring */
  stop(): void;

  /** Get performance metrics */
  getMetrics(): Promise<DatabaseMetrics>;

  /** Subscribe to events */
  on(event: string, listener: (data: any) => void): void;

  /** Unsubscribe from events */
  off(event: string, listener: (data: any) => void): void;
}

/**
 * Database performance metrics
 */
export interface DatabaseMetrics {
  connections: {
    total: number;
    active: number;
    idle: number;
    waiting: number;
  };
  queries: {
    total: number;
    perSecond: number;
    averageExecutionTime: number;
    slowQueries: SlowQuery[];
  };
  transactions: {
    active: number;
    perSecond: number;
    averageCommitTime: number;
  };
  locks: {
    waiting: number;
    acquired: number;
  };
  memory: {
    used: number;
    allocated: number;
  };
  timestamp: Date;
}

/**
 * Slow query information
 */
export interface SlowQuery {
  query: string;
  executionTime: number;
  timestamp: Date;
  bindings?: any[];
}
