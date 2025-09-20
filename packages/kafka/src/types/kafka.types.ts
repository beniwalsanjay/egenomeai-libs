/**
 * @file Kafka Types
 * Type definitions for Kafka operations and configuration
 */

import type {
    IKafkaProducer,
    ISchemaRegistryService,
    IKafkaProducerFactory,
    SchemaValidatedMessage,
    ProducerSendOptions,
    ProducerSendResult,
    DeliveryCallback,
  } from '../interfaces/producer.interface';
  
  /**
   * Re-export core types for convenience
   */
  export type {
    IKafkaProducer,
    ISchemaRegistryService,
    IKafkaProducerFactory,
    SchemaValidatedMessage,
    ProducerSendOptions,
    ProducerSendResult,
    DeliveryCallback,
  };
  
  /**
   * Kafka configuration environment variables
   */
  export interface KafkaEnvironmentConfig {
    KAFKA_BROKERS?: string;
    KAFKA_CLIENT_ID?: string;
    SCHEMA_REGISTRY_URL?: string;
    SCHEMA_REGISTRY_USERNAME?: string;
    SCHEMA_REGISTRY_PASSWORD?: string;
    SCHEMA_REGISTRY_API_KEY?: string;
    SCHEMA_REGISTRY_API_SECRET?: string;
    KAFKA_REQUEST_TIMEOUT?: string;
    KAFKA_MAX_WAIT_TIME?: string;
    KAFKA_RETRIES?: string;
    /** SASL authentication mechanism */
    KAFKA_SASL_MECHANISM?: string;
    /** SASL username */
    KAFKA_SASL_USERNAME?: string;
    /** SASL password */
    KAFKA_SASL_PASSWORD?: string;
    /** SSL: Reject unauthorized certificates */
    KAFKA_SSL_REJECT_UNAUTHORIZED?: string;
    /** SSL: CA certificate file path or content */
    KAFKA_SSL_CA?: string;
    /** SSL: Client certificate file path or content */
    KAFKA_SSL_CERT?: string;
    /** SSL: Client private key file path or content */
    KAFKA_SSL_KEY?: string;
    /** SSL: Private key passphrase */
    KAFKA_SSL_PASSPHRASE?: string;
    /** SSL: Server name for SNI */
    KAFKA_SSL_SERVERNAME?: string;
    /** SSL: Check server identity */
    KAFKA_SSL_CHECK_SERVER_IDENTITY?: string;
  }

  /**
   * Kafka SSL configuration
   */
  export interface KafkaSslConfig {
    /** SSL: Reject unauthorized certificates */
    rejectUnauthorized?: boolean;
    /** SSL: CA certificate file path or content */
    KAFKA_SSL_CA?: string;
    /** SSL: Client certificate file path or content */
    KAFKA_SSL_CERT?: string;
    /** SSL: Client private key file path or content */
    KAFKA_SSL_KEY?: string;
    /** SSL: Private key passphrase */
    KAFKA_SSL_PASSPHRASE?: string;
    /** SSL: Server name for SNI */
    KAFKA_SSL_SERVERNAME?: string;
    /** SSL: Check server identity */
    KAFKA_SSL_CHECK_SERVER_IDENTITY?: string;
  }
  /**
   * Topic configuration
   */
  export interface TopicConfig {
    /** Topic name */
    name: string;
    /** Number of partitions */
    partitions?: number;
    /** Replication factor */
    replicationFactor?: number;
    /** Topic configurations */
    configs?: Record<string, string>;
  }
  
  /**
   * Schema Registry configuration
   */
  export interface SchemaRegistryConfig {
    /** Schema Registry URL */
    url: string;
    /** Authentication configuration */
    auth?: {
      username: string;
      password: string;
    } | {
      apiKey: string;
      apiSecret: string;
    };
    /** Request timeout in ms */
    timeout?: number;
    /** Max number of cached schemas */
    cacheSize?: number;
  }
  
  /**
   * Compression configuration
   */
  export interface CompressionConfig {
    /** Compression type - always snappy for this library */
    type: 'snappy';
    /** Compression level (if applicable) */
    level?: number;
  }
  
  /**
   * Retry configuration
   */
  export interface RetryConfig {
    /** Maximum retry time in ms */
    maxRetryTime: number;
    /** Initial retry time in ms */
    initialRetryTime: number;
    /** Retry backoff factor */
    factor: number;
    /** Retry multiplier */
    multiplier: number;
    /** Maximum number of retries */
    retries: number;
  }
  
  /**
   * Producer configuration
   */
  export interface ProducerConfig {
    /** Kafka brokers */
    brokers: string[];
    /** Client ID */
    clientId: string;
    /** Schema Registry configuration */
    schemaRegistry: SchemaRegistryConfig;
    /** Compression configuration */
    compression: CompressionConfig;
    /** Retry configuration */
    retry?: Partial<RetryConfig>;
    /** Request timeout in ms */
    requestTimeout?: number;
    /** Max wait time for batch in ms */
    maxWaitTime?: number;
  }
  
  /**
   * Message headers type
   */
  export type MessageHeaders = Record<string, string | Buffer | undefined>;
  
  /**
   * Message key type
   */
  export type MessageKey = string | Buffer | null;
  
  /**
   * Message value type (before serialization)
   */
  export type MessageValue = unknown;
  
  /**
   * Serialized message value type
   */
  export type SerializedMessageValue = Buffer;
  
  /**
   * Schema validation result
   */
  export interface SchemaValidationResult {
    /** Is valid */
    isValid: boolean;
    /** Serialized data if valid */
    serializedData?: Buffer;
    /** Validation errors if invalid */
    errors?: string[];
    /** Schema version used */
    schemaVersion?: number;
  }
  
  /**
   * Producer metrics
   */
  export interface ProducerMetrics {
    /** Messages sent counter */
    messagesSent: number;
    /** Bytes sent counter */
    bytesSent: number;
    /** Send errors counter */
    sendErrors: number;
    /** Schema validation errors counter */
    schemaValidationErrors: number;
    /** Send latency histogram */
    sendLatencyMs: number[];
    /** Last send timestamp */
    lastSendTime?: Date;
    /** Producer start time */
    startTime: Date;
  }
  
  /**
   * Error types for Kafka operations
   */
  export enum KafkaErrorType {
    CONNECTION_ERROR = 'CONNECTION_ERROR',
    SCHEMA_VALIDATION_ERROR = 'SCHEMA_VALIDATION_ERROR',
    SEND_ERROR = 'SEND_ERROR',
    SERIALIZATION_ERROR = 'SERIALIZATION_ERROR',
    CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
    TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  }
  
  /**
   * Kafka error class
   */
  export interface KafkaError extends Error {
    type: KafkaErrorType;
    details?: Record<string, unknown>;
    retryable?: boolean;
  }
  
  /**
   * Producer event types
   */
  export enum ProducerEventType {
    CONNECTED = 'connected',
    DISCONNECTED = 'disconnected',
    MESSAGE_SENT = 'message_sent',
    SEND_ERROR = 'send_error',
    SCHEMA_VALIDATION_ERROR = 'schema_validation_error',
  }
  
  /**
   * Producer event
   */
  export interface ProducerEvent {
    type: ProducerEventType;
    timestamp: Date;
    data?: Record<string, unknown>;
    error?: Error;
  }
  
  /**
   * Producer event listener
   */
  export type ProducerEventListener = (event: ProducerEvent) => void | Promise<void>;
  
  /**
   * Logger interface for Kafka components
   */
  export interface KafkaLogger {
    debug(message: string, meta?: Record<string, unknown>): void;
    info(message: string, meta?: Record<string, unknown>): void;
    warn(message: string, meta?: Record<string, unknown>): void;
    error(message: string, error?: Error, meta?: Record<string, unknown>): void;
  }
  
  /**
   * Default configuration values
   */
  export const DEFAULT_CONFIG = {
    REQUEST_TIMEOUT: 30000,
    MAX_WAIT_TIME: 100,
    SCHEMA_REGISTRY_TIMEOUT: 5000,
    SCHEMA_CACHE_SIZE: 1000,
    COMPRESSION_TYPE: 'snappy' as const,
    RETRY: {
      maxRetryTime: 30000,
      initialRetryTime: 300,
      factor: 0.2,
      multiplier: 2,
      retries: 5,
    },
  } as const;
  
  /**
   * Environment variable mappings
   */
  export const ENV_MAPPINGS = {
    KAFKA_BROKERS: 'brokers',
    KAFKA_CLIENT_ID: 'clientId', 
    SCHEMA_REGISTRY_URL: 'schemaRegistry.url',
    SCHEMA_REGISTRY_USERNAME: 'schemaRegistry.auth.username',
    SCHEMA_REGISTRY_PASSWORD: 'schemaRegistry.auth.password',
    SCHEMA_REGISTRY_API_KEY: 'schemaRegistry.auth.apiKey',
    SCHEMA_REGISTRY_API_SECRET: 'schemaRegistry.auth.apiSecret',
    KAFKA_REQUEST_TIMEOUT: 'requestTimeout',
    KAFKA_MAX_WAIT_TIME: 'maxWaitTime',
    KAFKA_RETRIES: 'retry.retries',
  } as const;
