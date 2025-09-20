/**
 * @file Enterprise Kafka Package for eGenome AI
 * Clean, modular, and scalable Kafka producer solution with Schema Registry integration
 */

// Core interfaces and types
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
} from './interfaces/producer.interface';

export type {
  KafkaEnvironmentConfig,
  TopicConfig,
  SchemaRegistryConfig,
  CompressionConfig,
  RetryConfig,
  ProducerConfig,
  MessageHeaders,
  MessageKey,
  MessageValue,
  SerializedMessageValue,
  SchemaValidationResult,
  ProducerMetrics,
  KafkaError,
  ProducerEvent,
  ProducerEventListener,
  KafkaLogger,
} from './types/kafka.types';

// Enums and constants
export {
  CompressionType,
  SchemaType,
  ProducerEventType,
  KafkaErrorType,
  SchemaRegistryErrorType,
  ProducerState,
  DeliveryGuarantee,
  PartitionerType,
  LogLevel,
  SaslMechanism,
  SslProtocol,
  AckLevel,
  BatchStrategy,
  CompatibilityType,
  CleanupPolicy,
  CompressionCodec,
} from './enums/kafka.enums';

export {
  DEFAULT_KAFKA_CONFIG,
  DEFAULT_SCHEMA_REGISTRY_CONFIG,
  DEFAULT_COMPRESSION_CONFIG,
  DEFAULT_RETRY_CONFIG,
  PRODUCER_EVENTS,
  SCHEMA_REGISTRY_ENDPOINTS,
  MESSAGE_HEADERS,
  CONTENT_TYPES,
  COMPRESSION_TYPES,
  ERROR_MESSAGES,
  METRICS,
  ENV_VARS,
  SSL_CONFIG,
  LOG_LEVELS,
  TOPIC_CONVENTIONS,
  SCHEMA_CONVENTIONS,
} from './constants/kafka.constants';

// Result pattern
export type { Result } from './core/result';
export { Ok, Err, ResultUtils, isOk, isErr, ok, err } from './core/result';

// Error hierarchy
export type {
  EGenomeError,
  BaseKafkaError,
} from './core/errors';
export {
  KafkaConnectionError,
  SchemaValidationError,
  KafkaSendError,
  SerializationError,
  ConfigurationError,
  TimeoutError,
  AuthenticationError,
  AuthorizationError,
  SchemaRegistryError,
  SchemaNotFoundError,
  SubjectNotFoundError,
  VersionNotFoundError,
  KafkaErrorFactory,
  isKafkaError,
  isConnectionError,
  isSchemaValidationError,
  isSendError,
  isSerializationError,
  isConfigurationError,
  isTimeoutError,
  isSchemaRegistryError,
  isSchemaNotFoundError,
  isRetryableError,
  ERROR_CODES,
} from './core/errors';

// Producer implementations
export { KafkaProducer } from './producers/kafka-producer';

// Services
export { SchemaRegistryService } from './services/schema-registry.service';
export { KafkaProducerFactory } from './services/kafka-producer.factory';

// Utilities
export {
  ConsoleKafkaLogger,
  NoOpKafkaLogger,
  KafkaLoggerFactory,
  defaultLogger,
} from './utils/logger';

// Security utilities
export { 
  loadCertificateContent,
  validateSaslConfig,
  validateSslConfig,
  parseBooleanEnv,
  SECURITY_CONSTANTS 
} from './utils/security';

// Convenience functions
import { container } from './inversify';
import { KAFKA_TYPES } from './inversify';
import type { IKafkaProducerFactory,IKafkaProducerConfig, ProducerStats, ProducerHealth, } from './interfaces/producer.interface';
import type { IKafkaProducer, KafkaLogger } from './types/kafka.types';
import { KafkaLoggerFactory } from './utils/logger';
import { LogLevel } from './enums/kafka.enums';

/**
 * Get the global Kafka producer factory instance from DI container
 */
export function getKafkaProducerFactory(): IKafkaProducerFactory {
  return container.get<IKafkaProducerFactory>(KAFKA_TYPES.IKafkaProducerFactory);
}

/**
 * Create a Kafka producer with configuration
 */
export async function createKafkaProducer(config: IKafkaProducerConfig): Promise<IKafkaProducer> {
  const factory = getKafkaProducerFactory();
  return factory.createProducer(config);
}

/**
 * Create a Kafka producer from environment variables
 */
export async function createKafkaProducerFromEnvironment(): Promise<IKafkaProducer> {
  const factory = getKafkaProducerFactory();
  return factory.createProducerFromEnvironment();
}

/**
 * Get or create a cached Kafka producer
 */
export async function getOrCreateKafkaProducer(
  key: string,
  config: IKafkaProducerConfig
): Promise<IKafkaProducer> {
  const factory = getKafkaProducerFactory();
  return factory.getOrCreateProducer(key, config);
}

/**
 * Quick setup for development
 */
export async function setupDevelopmentKafka(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId?: string;
}): Promise<IKafkaProducer> {
  const producerConfig: IKafkaProducerConfig = {
    brokers: config.brokers,
    clientId: config.clientId || 'egenome-kafka-dev',
    schemaRegistryUrl: config.schemaRegistryUrl,
    compression: 'snappy',
    maxWaitTime: 100,
    requestTimeout: 30000,
  };

  return createKafkaProducer(producerConfig);
}

/**
 * Quick setup for production
 */
export async function setupProductionKafka(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId: string;
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
  sasl?: {
    mechanism: 'plain' | 'scram-sha-256' | 'scram-sha-512' | 'oauthbearer';
    username?: string;
    password?: string;
    oauthBearerProvider?: () => Promise<{ value: string; }>;
  };
  ssl?: {
    rejectUnauthorized?: boolean;
    ca?: string | Buffer | Array<string | Buffer>;
    cert?: string | Buffer | Array<string | Buffer>;
    key?: string | Buffer | Array<string | Buffer>;
    passphrase?: string;
    servername?: string;
    checkServerIdentity?: boolean;
  };
}): Promise<IKafkaProducer> {
  const producerConfig: IKafkaProducerConfig = {
    brokers: config.brokers,
    clientId: config.clientId,
    schemaRegistryUrl: config.schemaRegistryUrl,
    schemaRegistryAuth: config.schemaRegistryAuth,
    sasl: config.sasl,
    ssl: config.ssl,
    compression: 'snappy',
    maxWaitTime: 50, // Faster for production
    requestTimeout: 10000,
    retry: {
      maxRetryTime: 30000,
      initialRetryTime: 300,
      factor: 0.2,
      multiplier: 2,
      retries: 5,
    },
  };

  return createKafkaProducer(producerConfig);
}

/**
 * Setup Kafka with SASL PLAIN authentication
 */
export async function setupKafkaWithSaslPlain(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId: string;
  saslUsername: string;
  saslPassword: string;
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
}): Promise<IKafkaProducer> {
  return setupProductionKafka({
    ...config,
    sasl: {
      mechanism: 'plain',
      username: config.saslUsername,
      password: config.saslPassword,
    },
  });
}

/**
 * Setup Kafka with SASL SCRAM-SHA-256 authentication
 */
export async function setupKafkaWithSaslScram256(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId: string;
  saslUsername: string;
  saslPassword: string;
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
}): Promise<IKafkaProducer> {
  return setupProductionKafka({
    ...config,
    sasl: {
      mechanism: 'scram-sha-256',
      username: config.saslUsername,
      password: config.saslPassword,
    },
  });
}

/**
 * Setup Kafka with SSL/TLS encryption
 */
export async function setupKafkaWithSsl(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId: string;
  ssl: {
    rejectUnauthorized?: boolean;
    ca?: string | Buffer | Array<string | Buffer>;
    cert?: string | Buffer | Array<string | Buffer>;
    key?: string | Buffer | Array<string | Buffer>;
    passphrase?: string;
    servername?: string;
    checkServerIdentity?: boolean;
  };
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
}): Promise<IKafkaProducer> {
  return setupProductionKafka({
    ...config,
    ssl: config.ssl,
  });
}

/**
 * Setup Kafka with both SASL and SSL/TLS (most secure)
 */
export async function setupKafkaWithSaslAndSsl(config: {
  brokers: string[];
  schemaRegistryUrl: string;
  clientId: string;
  sasl: {
    mechanism: 'plain' | 'scram-sha-256' | 'scram-sha-512';
    username: string;
    password: string;
  };
  ssl: {
    rejectUnauthorized?: boolean;
    ca?: string | Buffer | Array<string | Buffer>;
    cert?: string | Buffer | Array<string | Buffer>;
    key?: string | Buffer | Array<string | Buffer>;
    passphrase?: string;
    servername?: string;
    checkServerIdentity?: boolean;
  };
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
}): Promise<IKafkaProducer> {
  return setupProductionKafka({
    ...config,
    sasl: config.sasl,
    ssl: config.ssl,
  });
}

/**
 * Create a development logger
 */
export function createDevelopmentLogger(): KafkaLogger {
  return KafkaLoggerFactory.createConsoleLogger(LogLevel.DEBUG);
}

/**
 * Create a production logger
 */
export function createProductionLogger(): KafkaLogger {
  return KafkaLoggerFactory.createConsoleLogger(LogLevel.INFO);
}

/**
 * Health check for Kafka setup
 */
export async function kafkaHealthCheck(producer: IKafkaProducer): Promise<{
  kafka: boolean;
  schemaRegistry: boolean;
  overall: boolean;
}> {
  try {
    const health = await producer.getHealth();
    return {
      kafka: health.connected,
      schemaRegistry: health.isHealthy && !health.error?.includes('Schema Registry'),
      overall: health.isHealthy,
    };
  } catch (error) {
    return {
      kafka: false,
      schemaRegistry: false,
      overall: false,
    };
  }
}

/**
 * Get comprehensive Kafka statistics
 */
export async function getKafkaStats(producer: IKafkaProducer): Promise<{
  producer: ProducerStats;
  health: ProducerHealth;
}> {
  const [stats, health] = await Promise.all([
    Promise.resolve(producer.getStats()),
    producer.getHealth(),
  ]);

  return { producer: stats, health };
}

// Re-export for direct access
// export type { IKafkaProducer, IKafkaProducerConfig, SchemaValidatedMessage };
export { createKafkaProducer as createProducer };
export { createKafkaProducerFromEnvironment as createProducerFromEnvironment };


// Dependency injection
export * from './inversify';
