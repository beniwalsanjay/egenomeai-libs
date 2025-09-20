/**
 * @file eGenome AI Enterprise Libraries Collection
 *
 * This is the main aggregator package that provides access to all eGenome AI enterprise libraries:
 * - Logger: Enterprise-level logging with structured output, multiple transports, and monitoring
 * - Cache: Multi-tier caching system with Redis, Memory, and hybrid support
 * - Database: Database management with Knex.js integration, migrations, and monitoring
 * - Kafka: Enterprise Kafka producer with schema validation and monitoring
 * - AWS: Scalable AWS SDK wrapper with S3 presigned URLs and multi-service support
 *
 * You can import individual packages or use this aggregator for convenience.
 *
 * @example
 * ```typescript
 * // Import everything
 * import * as EGenome from 'egenomeai-libs';
 *
 * // Or import specific modules
 * import { createLogger } from 'egenomeai-libs/logger';
 * import { createCache } from 'egenomeai-libs/cache';
 * import { setupPostgreSQL } from 'egenomeai-libs/database';
 * import { createKafkaProducer } from 'egenomeai-libs/kafka';
 * import { S3Service } from 'egenomeai-libs/aws';
 * ```
 */

import type { IKeyValueStore } from '@egenomeai-libs/cache';
import type { IDatabaseManager } from '@egenomeai-libs/database';
import type { ILogger } from '@egenomeai-libs/logger';
import type { IAwsWrapper } from '@egenomeai-libs/aws';
import type { IKafkaProducer, IKafkaProducerConfig } from '@egenomeai-libs/kafka';

// Clean Logger API exports
export * as Logger from '@egenomeai-libs/logger';
export {
  createLogger,
  createServiceLogger,
  setupDevelopmentLogging,
  setupProductionLogging,
  LogLevel,
  TransportType,
  LogFormat,
  getLoggerFactory,
  cleanup as cleanupLoggers,
  LOGGER_TYPES,
  SERVICE_TYPES as LoggerServiceTypes,
  TRANSPORT_TYPES as LoggerTransportTypes,
  // Simplified error system
  LoggableError,
  createError,
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createConflictError,
  createRateLimitError,
  createTimeoutError,
  createNetworkError,
  createServiceUnavailableError,
  createBusinessError,
  createSystemError,
  ErrorHandler,
  createErrorHandler,
  ErrorType,
  ErrorSeverity,
  HttpStatus,
  // Module for distributed systems
  loggerContainerModule,
} from '@egenomeai-libs/logger';

export type {
  ILogger,
  ILoggerFactory,
  LoggerConfig,
  TransportConfig,
  LogEntry,
  LogMetadata,
  // Simplified error system types
  ILoggableError,
  ErrorContext,
  ErrorOptions,
  IErrorHandler,
} from '@egenomeai-libs/logger';

// Re-export all cache functionality
export * as Cache from '@egenomeai-libs/cache';
export {
  createMemoryStore,
  createRedisStore,
  createProductionStore,
  createStoreFromUrl,
  cacheItem,
  simpleCacheItem,
  cacheMultipleItems,
  cacheWithInvalidation,
  StoreType,
  EvictionPolicy,
  StoreFactory,
  CacheItemService,
  getGlobalConfig as getCacheConfig,
  getStoreFactory,
  getCacheService,
  container as cacheContainer,
  CACHE_TYPES as CacheTypes,
  // Module for distributed systems
  cacheContainerModule,
} from '@egenomeai-libs/cache';
export type {
  IKeyValueStore,
  IEvictableStore,
  ICacheService,
  IStoreFactory,
  SetOptions,
  GetOptions,
  ValueMetadata,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
  CacheItemInput,
  CacheItemOptions,
  CacheResult,
  StoreOptions,
  MultiTierConfig,
  EGenomeCacheConfig,
  MemoryStoreConfig,
  RedisStoreConfig,
} from '@egenomeai-libs/cache';

// Re-export all database functionality
export * as Database from '@egenomeai-libs/database';
export {
  setupPostgreSQL,
  setupMySQL,
  setupSQLite,
  setupFromEnvironment,
  createDatabaseManager,
  cleanup as cleanupDatabase,
  DatabaseManager,
  DatabaseHealthMonitor,
  MigrationManager,
  // Enums
  DatabaseType,
  ConnectionState,
  DatabaseErrorCode,
  IsolationLevel,
  // DI types and module
  DATABASE_TYPES,
  databaseContainerModule,
} from '@egenomeai-libs/database';
export type {
  IDatabaseManager,
  DatabaseConfig,
  DatabaseHealth,
  DatabaseStats,
  TransactionOptions,
  IRepository,
} from '@egenomeai-libs/database';

// Re-export all Kafka functionality
export * as Kafka from '@egenomeai-libs/kafka';
export {
  createKafkaProducer,
  createKafkaProducerFromEnvironment,
  getOrCreateKafkaProducer,
  setupDevelopmentKafka,
  setupProductionKafka,
  kafkaHealthCheck,
  getKafkaStats,
  KafkaProducer,
  KafkaProducerFactory,
  SchemaRegistryService,
  CompressionType,
  ProducerEventType,
  KafkaErrorType,
  LogLevel as KafkaLogLevel,
  getKafkaProducerFactory,
  container as kafkaContainer,
  KAFKA_TYPES as KafkaTypes,
  // Module for distributed systems
  kafkaContainerModule,
} from '@egenomeai-libs/kafka';
export type {
  IKafkaProducer,
  IKafkaProducerFactory,
  ISchemaRegistryService,
  IKafkaProducerConfig,
  SchemaValidatedMessage,
  ProducerSendOptions,
  ProducerSendResult,
  ProducerHealth,
  ProducerStats,
  DeliveryCallback,
  KafkaEnvironmentConfig,
  SchemaRegistryConfig,
  KafkaLogger,
  ProducerMetrics,
} from '@egenomeai-libs/kafka';

// Re-export all AWS functionality
export * as AWS from '@egenomeai-libs/aws';
export {
  S3Service,
  S3ServiceFactory,
  AwsWrapper,
  ServiceRegistry,
  AwsConfigHelper,
  ValidationHelper,
  createAwsContainer,
  getContainer as getAwsContainer,
  container as awsContainer,
  AWS_TYPES as AwsTypes,
  SERVICE_TYPES as AwsServiceTypes,
  FACTORY_TYPES as AwsFactoryTypes,
  // Module for distributed systems
  awsContainerModule,
} from '@egenomeai-libs/aws';
export type {
  IS3Service,
  IAwsWrapper,
  IServiceRegistry,
  S3ServiceConfig,
  AwsWrapperConfig,
  S3PresignedUrlOptions,
  S3PresignedUrlResult,
  S3UploadOptions,
  S3DownloadOptions,
  S3ObjectMetadata,
  S3ListObjectsOptions,
  S3ListObjectsResult,
  AwsResult,
  BaseAwsServiceConfig,
  AwsCredentials,
  AwsRegion,
} from '@egenomeai-libs/aws';

// Convenience functions for quick setup
export interface EGenomeConfig {
  /** Service name for logging and monitoring */
  service?: string;
  /** Environment (development, staging, production) */
  environment?: string;
  /** Logger configuration */
  logger?: {
    level?: string;
    enableConsole?: boolean;
    enableFile?: boolean;
    filePath?: string;
  };
  /** Cache configuration */
  cache?: {
    type?: 'memory' | 'redis' | 'multi-tier';
    namespace?: string;
    redis?: {
      host?: string;
      port?: number;
      password?: string;
      keyPrefix?: string;
    };
    memory?: {
      maxItems?: number;
      maxMemoryBytes?: number;
      defaultTtl?: number;
    };
    multiTier?: {
      l1TtlMs?: number;
      l2TtlMs?: number;
      populateL1OnL2Hit?: boolean;
      writeThrough?: boolean;
    };
  };
  /** Database configuration */
  database?: {
    type?: 'postgresql' | 'mysql' | 'sqlite';
    host?: string;
    port?: number;
    database: string;
    user?: string;
    password?: string;
  };
  /** Kafka configuration */
  kafka?: {
    brokers?: string[];
    clientId?: string;
    schemaRegistryUrl?: string;
    schemaRegistryAuth?: {
      username: string;
      password: string;
    } | {
      apiKey: string;
      apiSecret: string;
    };
    requestTimeout?: number;
    maxWaitTime?: number;
  };
  /** AWS configuration */
  aws?: {
    region?: string;
    credentials?: {
      accessKeyId: string;
      secretAccessKey: string;
      sessionToken?: string;
    };
    services?: {
      s3?: {
        region?: string;
        defaultBucket?: string;
        endpoint?: string;
      };
    };
  };
}

/**
 * Global eGenome instance for convenience
 */
export class EGenome {
  private static instance: EGenome | undefined = undefined;
  private _logger?: ILogger;
  private _cache?: IKeyValueStore;
  private _database?: IDatabaseManager;
  private _kafka?: IKafkaProducer;
  private _aws?: IAwsWrapper;

  private constructor(private config: EGenomeConfig) {}

  /**
   * Initialize eGenome with configuration
   */
  static async initialize(config: EGenomeConfig): Promise<EGenome> {
    if (EGenome.instance) {
      console.warn('EGenome already initialized. Use EGenome.getInstance() instead.');
      return EGenome.instance;
    }

    const instance = new EGenome(config);
    await instance.setup();
    EGenome.instance = instance;
    return instance;
  }

  /**
   * Get the singleton instance
   */
  static getInstance(): EGenome {
    if (!EGenome.instance) {
      throw new Error('EGenome not initialized. Call EGenome.initialize() first.');
    }
    return EGenome.instance;
  }

  /**
   * Setup all services
   */
  private async setup(): Promise<void> {
    // Setup logger
    if (this.config.logger) {
      const { setupDevelopmentLogging, setupProductionLogging } = await import(
        '@egenomeai-libs/logger'
      );

      if (this.config.environment === 'production') {
        this._logger = setupProductionLogging(
          this.config.service || 'egenome-service'
        );
      } else {
        this._logger = setupDevelopmentLogging(
          this.config.service || 'egenome-service'
        );
      }

      this._logger.info('Logger initialized', { service: this.config.service });
    }

    // Setup cache
    if (this.config.cache) {
      const { 
        createMemoryStore, 
        createRedisStore, 
        getStoreFactory,
        StoreType 
      } = await import('@egenomeai-libs/cache');

      const {namespace} = this.config.cache;

      switch (this.config.cache.type) {
        case 'redis':
          this._cache = await createRedisStore(this.config.cache.redis);
          break;
        case 'multi-tier': {
          const factory = getStoreFactory();
          const storeOptions: {
            type: typeof StoreType.MULTI_TIER;
            multiTierConfig?: Record<string, unknown>;
            namespace?: string;
          } = {
            type: StoreType.MULTI_TIER,
          };
          if (this.config.cache.multiTier) {
            storeOptions.multiTierConfig = this.config.cache.multiTier;
          }
          if (namespace) {
            storeOptions.namespace = namespace;
          }
          this._cache = await factory.createStore(storeOptions);
          break;
        }
        case 'memory':
        default:
          this._cache = await createMemoryStore(this.config.cache.memory);
          break;
      }

      if (this._logger) {
        this._logger.info('Cache initialized', { 
          type: this.config.cache.type,
          namespace: this.config.cache.namespace 
        });
      }
    }

    // Setup database
    if (this.config.database) {
      const { setupPostgreSQL, setupMySQL, setupSQLite } = await import('@egenomeai-libs/database');

      switch (this.config.database.type) {
        case 'postgresql':
          this._database = await setupPostgreSQL({
            host: this.config.database.host || 'localhost',
            port: this.config.database.port || 5432,
            database: this.config.database.database,
            user: this.config.database.user!,
            password: this.config.database.password!,
          });
          break;
        case 'mysql':
          this._database = await setupMySQL({
            host: this.config.database.host || 'localhost',
            port: this.config.database.port || 3306,
            database: this.config.database.database,
            user: this.config.database.user!,
            password: this.config.database.password!,
          });
          break;
        case 'sqlite':
          this._database = await setupSQLite({
            filename: this.config.database.database,
          });
          break;
        default:
          throw new Error(`Unsupported database type: ${this.config.database.type}`);
      }

      if (this._logger) {
        this._logger.info('Database initialized', { type: this.config.database.type });
      }
    }

    // Setup Kafka
    if (this.config.kafka) {
      const { createKafkaProducer } = await import('@egenomeai-libs/kafka');

      if (!this.config.kafka.brokers || !this.config.kafka.schemaRegistryUrl) {
        throw new Error('Kafka configuration requires brokers and schemaRegistryUrl');
      }

      const kafkaConfig: IKafkaProducerConfig = {
        brokers: this.config.kafka.brokers,
        clientId: this.config.kafka.clientId || `${this.config.service || 'egenome'}-kafka`,
        schemaRegistryUrl: this.config.kafka.schemaRegistryUrl,
        ...(this.config.kafka.schemaRegistryAuth && { schemaRegistryAuth: this.config.kafka.schemaRegistryAuth }),
        compression: 'snappy',
        ...(this.config.kafka.requestTimeout && { requestTimeout: this.config.kafka.requestTimeout }),
        ...(this.config.kafka.maxWaitTime && { maxWaitTime: this.config.kafka.maxWaitTime }),
      };

      this._kafka = await createKafkaProducer(kafkaConfig);

      if (this._logger) {
        this._logger.info('Kafka producer initialized', {
          brokers: this.config.kafka.brokers.length,
          clientId: kafkaConfig.clientId,
          schemaRegistryUrl: this.config.kafka.schemaRegistryUrl,
        });
      }
    }

    // Setup AWS
    if (this.config.aws) {
      const { AwsWrapper, ServiceRegistry } = await import('@egenomeai-libs/aws');
      const serviceRegistry = new ServiceRegistry();
      this._aws = new AwsWrapper(serviceRegistry);
      
      const awsConfig: any = {
        defaultRegion: this.config.aws.region || 'us-east-1',
        ...(this.config.aws.credentials && { credentials: this.config.aws.credentials }),
        services: this.config.aws.services || {},
      };

      await this._aws.initialize(awsConfig);

      if (this._logger) {
        this._logger.info('AWS wrapper initialized', {
          region: awsConfig.defaultRegion,
          services: Object.keys(awsConfig.services).length,
        });
      }
    }
  }

  /**
   * Get logger instance
   */
  get logger(): ILogger {
    if (!this._logger) {
      throw new Error('Logger not initialized');
    }
    return this._logger;
  }

  /**
   * Get cache instance
   */
  get cache(): IKeyValueStore {
    if (!this._cache) {
      throw new Error('Cache not initialized');
    }
    return this._cache;
  }

  /**
   * Get database instance
   */
  get database(): IDatabaseManager {
    if (!this._database) {
      throw new Error('Database not initialized');
    }
    return this._database;
  }

  /**
   * Get Kafka producer instance
   */
  get kafka(): IKafkaProducer {
    if (!this._kafka) {
      throw new Error('Kafka not initialized');
    }
    return this._kafka;
  }

  /**
   * Get AWS wrapper instance
   */
  get aws(): IAwsWrapper {
    if (!this._aws) {
      throw new Error('AWS not initialized');
    }
    return this._aws;
  }

  /**
   * Check health of all services
   */
  async healthCheck(): Promise<{
    logger: boolean;
    cache: boolean;
    database: boolean;
    kafka: boolean;
    aws: boolean;
    overall: boolean;
  }> {
    const health = {
      logger: !!this._logger,
      cache: false,
      database: false,
      kafka: false,
      aws: false,
      overall: false,
    };

    // Check cache health
    if (this._cache) {
      try {
        const result = await this._cache.ping();
        health.cache = result.ok && result.value;
      } catch (error) {
        health.cache = false;
      }
    }

    // Check database health
    if (this._database) {
      try {
        const dbHealth = await this._database.healthCheck();
        health.database = dbHealth.isHealthy;
      } catch (error) {
        health.database = false;
      }
    }

    // Check Kafka health
    if (this._kafka) {
      try {
        const kafkaHealth = await this._kafka.getHealth();
        health.kafka = kafkaHealth.isHealthy;
      } catch (error) {
        health.kafka = false;
      }
    }

    // Check AWS health
    if (this._aws) {
      try {
        const awsHealth = await this._aws.healthCheck();
        health.aws = awsHealth.success;
      } catch (error) {
        health.aws = false;
      }
    }

    health.overall =
      health.logger &&
      (this._cache ? health.cache : true) &&
      (this._database ? health.database : true) &&
      (this._kafka ? health.kafka : true) &&
      (this._aws ? health.aws : true);

    return health;
  }

  /**
   * Get statistics from all services
   */
  async getStats(): Promise<{
    cache?: unknown;
    database?: unknown;
    kafka?: unknown;
    aws?: unknown;
  }> {
    const stats: Record<string, unknown> = {};

    if (this._cache) {
      try {
        const cacheStats = await this._cache.getStats();
        if (cacheStats.ok) {
          stats.cache = cacheStats.value;
        }
      } catch (error) {
        stats.cache = { error: (error as Error).message };
      }
    }

    if (this._database) {
      try {
        stats.database = await this._database.getStats();
      } catch (error) {
        stats.database = { error: (error as Error).message };
      }
    }

    if (this._kafka) {
      try {
        stats.kafka = this._kafka.getStats();
      } catch (error) {
        stats.kafka = { error: (error as Error).message };
      }
    }

    if (this._aws) {
      try {
        const awsHealthResult = await this._aws.healthCheck();
        stats.aws = awsHealthResult.data;
      } catch (error) {
        stats.aws = { error: (error as Error).message };
      }
    }

    return stats;
  }

  /**
   * Cleanup all services
   */
  async cleanup(): Promise<void> {
    if (this._logger) {
      this._logger.info('Shutting down eGenome services');
    }

    const cleanupPromises: Promise<unknown>[] = [];

    if (this._cache) {
      cleanupPromises.push(this._cache.close());
    }

    if (this._database) {
      cleanupPromises.push(this._database.close());
    }

    if (this._kafka) {
      cleanupPromises.push(this._kafka.disconnect());
    }

    if (this._aws) {
      cleanupPromises.push(this._aws.destroy());
    }

    await Promise.all(cleanupPromises);

    if (this._logger) {
      this._logger.info('eGenome services shut down');
    }

    EGenome.instance = undefined;
  }

  /**
   * Static cleanup method for graceful shutdown
   */
  static async cleanupGlobal(): Promise<void> {
    const {instance} = EGenome;
    if (instance) {
      await instance.cleanup();
    }
  }
}

/**
 * Quick initialization for development
 */
export async function initializeDevelopment(serviceName: string = 'egenome-dev'): Promise<EGenome> {
  return EGenome.initialize({
    service: serviceName,
    environment: 'development',
    logger: {
      level: 'debug',
      enableConsole: true,
    },
    cache: {
      type: 'memory',
    },
  });
}

/**
 * Quick initialization for production
 */
export async function initializeProduction(config: {
  serviceName: string;
  database: EGenomeConfig['database'];
  redis?: NonNullable<EGenomeConfig['cache']>['redis'];
}): Promise<EGenome> {
  return EGenome.initialize({
    service: config.serviceName,
    environment: 'production',
    logger: {
      level: 'info',
      enableConsole: false,
      enableFile: true,
      filePath: `logs/${config.serviceName}.log`,
    },
    cache: config.redis
      ? {
          type: 'redis' as const,
          redis: config.redis,
        }
      : {
          type: 'memory' as const,
        },
    database: config.database!,
  });
}

/**
 * Cleanup function for graceful shutdown
 */
export async function cleanup(): Promise<void> {
  await EGenome.cleanupGlobal();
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

// Default export for convenience
export default EGenome;
