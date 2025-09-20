/**
 * @file Kafka Constants
 * Default values and configuration constants for Kafka operations
 */

import type { RetryConfig, CompressionConfig } from '../types/kafka.types';

/**
 * Default Kafka producer configuration
 */
export const DEFAULT_KAFKA_CONFIG = {
  /** Default request timeout in milliseconds */
  REQUEST_TIMEOUT: 30000,
  
  /** Default max wait time for batch in milliseconds */
  MAX_WAIT_TIME: 100,
  
  /** Default client ID prefix */
  CLIENT_ID_PREFIX: 'egenome-kafka-producer',
  
  /** Default partition count for new topics */
  DEFAULT_PARTITIONS: 3,
  
  /** Default replication factor */
  DEFAULT_REPLICATION_FACTOR: 1,

  /** Default retry configuration */
  DEFAULT_RETRY_CONFIG: {
    maxRetryTime: 30000,
    initialRetryTime: 300,
    factor: 0.2,
    multiplier: 2,
    retries: 5,
  }
} as const;

/**
 * Default Schema Registry configuration
 */
export const DEFAULT_SCHEMA_REGISTRY_CONFIG = {
  /** Default request timeout in milliseconds */
  TIMEOUT: 5000,
  
  /** Default cache size for schemas */
  CACHE_SIZE: 1000,
  
  /** Default retry count for schema operations */
  RETRIES: 3,
  
  /** Default retry delay in milliseconds */
  RETRY_DELAY: 1000,
} as const;

/**
 * Default compression configuration
 */
export const DEFAULT_COMPRESSION_CONFIG: CompressionConfig = {
  type: 'snappy',
} as const;

/**
 * Default retry configuration
 */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetryTime: 30000,
  initialRetryTime: 300,
  factor: 0.2,
  multiplier: 2,
  retries: 5,
} as const;

/**
 * Kafka producer events
 */
export const PRODUCER_EVENTS = {
  CONNECT: 'producer.connect',
  DISCONNECT: 'producer.disconnect',
  REQUEST: 'producer.network.request',
  REQUEST_TIMEOUT: 'producer.network.request_timeout',
  REQUEST_QUEUE_SIZE: 'producer.network.request_queue_size',
} as const;

/**
 * Schema Registry endpoints
 */
export const SCHEMA_REGISTRY_ENDPOINTS = {
  SUBJECTS: '/subjects',
  SCHEMAS: '/schemas',
  CONFIG: '/config',
  MODE: '/mode',
} as const;

/**
 * Kafka message headers
 */
export const MESSAGE_HEADERS = {
  CONTENT_TYPE: 'content-type',
  CORRELATION_ID: 'correlation-id',
  TIMESTAMP: 'timestamp',
  SOURCE: 'source',
  SCHEMA_SUBJECT: 'schema-subject',
  SCHEMA_VERSION: 'schema-version',
} as const;

/**
 * Content types for messages
 */
export const CONTENT_TYPES = {
  AVRO: 'application/avro',
  JSON: 'application/json',
  PROTOBUF: 'application/x-protobuf',
  TEXT: 'text/plain',
} as const;

/**
 * Compression types
 */
export const COMPRESSION_TYPES = {
  NONE: 'none',
  GZIP: 'gzip',
  SNAPPY: 'snappy',
  LZ4: 'lz4',
  ZSTD: 'zstd',
} as const;

/**
 * Error messages
 */
export const ERROR_MESSAGES = {
  PRODUCER_NOT_CONNECTED: 'Producer is not connected to Kafka',
  SCHEMA_VALIDATION_FAILED: 'Schema validation failed',
  SCHEMA_NOT_FOUND: 'Schema not found',
  SERIALIZATION_FAILED: 'Message serialization failed',
  SEND_TIMEOUT: 'Send operation timed out',
  CONNECTION_FAILED: 'Failed to connect to Kafka',
  INVALID_CONFIGURATION: 'Invalid producer configuration',
  SCHEMA_REGISTRY_UNAVAILABLE: 'Schema Registry is unavailable',
} as const;

/**
 * Metrics constants
 */
export const METRICS = {
  /** Default histogram buckets for latency metrics (in milliseconds) */
  LATENCY_BUCKETS: [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
  
  /** Default metrics collection interval in milliseconds */
  COLLECTION_INTERVAL: 10000,
  
  /** Maximum number of events to keep in memory for metrics */
  MAX_EVENTS: 10000,
} as const;

/**
 * Environment variable names
 */
export const ENV_VARS = {
  KAFKA_BROKERS: 'KAFKA_BROKERS',
  KAFKA_CLIENT_ID: 'KAFKA_CLIENT_ID',
  SCHEMA_REGISTRY_URL: 'SCHEMA_REGISTRY_URL',
  SCHEMA_REGISTRY_USERNAME: 'SCHEMA_REGISTRY_USERNAME',
  SCHEMA_REGISTRY_PASSWORD: 'SCHEMA_REGISTRY_PASSWORD',
  SCHEMA_REGISTRY_API_KEY: 'SCHEMA_REGISTRY_API_KEY',
  SCHEMA_REGISTRY_API_SECRET: 'SCHEMA_REGISTRY_API_SECRET',
  KAFKA_REQUEST_TIMEOUT: 'KAFKA_REQUEST_TIMEOUT',
  KAFKA_MAX_WAIT_TIME: 'KAFKA_MAX_WAIT_TIME',
  KAFKA_RETRIES: 'KAFKA_RETRIES',
  KAFKA_ENABLE_SSL: 'KAFKA_ENABLE_SSL',
  KAFKA_LOG_LEVEL: 'KAFKA_LOG_LEVEL',
} as const;

/**
 * SSL configuration constants
 */
export const SSL_CONFIG = {
  DEFAULT_CA_PATHS: ['/etc/ssl/certs/ca-certificates.crt', '/etc/ssl/certs/ca-bundle.crt'],
  DEFAULT_CIPHER_SUITES: ['ECDHE-RSA-AES256-GCM-SHA384', 'ECDHE-RSA-AES128-GCM-SHA256'],
} as const;

/**
 * Log levels
 */
export const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
} as const;

/**
 * Topic naming conventions
 */
export const TOPIC_CONVENTIONS = {
  SEPARATOR: '.',
  PREFIX_PATTERN: /^[a-z][a-z0-9]*$/,
  SUFFIX_PATTERN: /^[a-z0-9]+$/,
  MAX_LENGTH: 249,
  RESERVED_NAMES: ['__consumer_offsets', '__transaction_state'],
} as const;

/**
 * Schema subject naming conventions
 */
export const SCHEMA_CONVENTIONS = {
  VALUE_SUFFIX: '-value',
  KEY_SUFFIX: '-key',
  SEPARATOR: '.',
  MAX_LENGTH: 255,
} as const;
