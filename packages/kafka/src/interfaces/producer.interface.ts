/**
 * @file Kafka Producer Interfaces
 * Enterprise-level Kafka producer abstractions with Schema Registry integration
 */

import type { RecordMetadata } from 'kafkajs';

/**
 * Delivery acknowledgment callback after message is sent
 */
export interface DeliveryCallback {
  (metadata: RecordMetadata, error?: Error): void | Promise<void>;
}

/**
 * Message with schema validation
 */
export interface SchemaValidatedMessage {
  /** Schema subject name */
  subject: string;
  /** Schema version (optional, uses latest if not provided) */
  version?: number;
  /** Message key (optional) */
  key?: string | Buffer;
  /** Message value - will be validated against schema */
  value: unknown;
  /** Message headers (optional) */
  headers?: Record<string, string | Buffer>;
  /** Partition to send to (optional, uses partitioner if not provided) */
  partition?: number;
  /** Message timestamp (optional) */
  timestamp?: string;
}

/**
 * Producer configuration
 */
export interface IKafkaProducerConfig {
  /** Kafka broker addresses */
  brokers: string[];
  /** Client ID for this producer */
  clientId: string;
  /** Schema Registry URL */
  schemaRegistryUrl: string;
  /** Schema Registry authentication (optional) */
  schemaRegistryAuth?: {
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
  /** Max wait time for batch send in ms (default: 100) */
  maxWaitTime?: number;
  /** Compression type - always Snappy for this library */
  compression?: 'snappy';
  /** Request timeout in ms (default: 30000) */
  requestTimeout?: number;
  /** Retry configuration */
  retry?: {
    maxRetryTime?: number;
    initialRetryTime?: number;
    factor?: number;
    multiplier?: number;
    retries?: number;
  };
  /** SASL authentication configuration for Kafka brokers */
  sasl?: {
    mechanism: 'plain' | 'scram-sha-256' | 'scram-sha-512' | 'oauthbearer';
    username?: string;
    password?: string;
    /** OAuth Bearer token (for OAUTHBEARER mechanism) */
    oauthBearerProvider?: () => Promise<{ value: string; }>;
  };
  /** SSL/TLS configuration for Kafka brokers */
  ssl?: {
    /** Reject unauthorized SSL certificates (default: true) */
    rejectUnauthorized?: boolean;
    /** CA certificate */
    ca?: string | Buffer | Array<string | Buffer>;
    /** Client certificate */
    cert?: string | Buffer | Array<string | Buffer>;
    /** Client private key */
    key?: string | Buffer | Array<string | Buffer>;
    /** Passphrase for the private key */
    passphrase?: string;
    /** Server name for SNI */
    servername?: string;
    /** Check server identity (default: true) */
    checkServerIdentity?: boolean;
  };
}

/**
 * Producer send options
 */
export interface ProducerSendOptions {
  /** Topic to send to */
  topic: string;
  /** Messages to send */
  messages: SchemaValidatedMessage[];
  /** Delivery acknowledgment callback */
  onDelivery?: DeliveryCallback;
  /** Send timeout in ms (optional) */
  timeout?: number;
}

/**
 * Producer batch send result
 */
export interface ProducerSendResult {
  /** Topic that was sent to */
  topic: string;
  /** Number of messages sent */
  messageCount: number;
  /** Metadata for each message sent */
  metadata: RecordMetadata[];
  /** Send duration in milliseconds */
  duration: number;
}

/**
 * Producer health status
 */
export interface ProducerHealth {
  /** Is producer healthy */
  isHealthy: boolean;
  /** Last successful send timestamp */
  lastSuccessfulSend?: Date;
  /** Connection status */
  connected: boolean;
  /** Error message if unhealthy */
  error?: string;
}

/**
 * Producer statistics
 */
export interface ProducerStats {
  /** Total messages sent */
  totalMessagesSent: number;
  /** Total bytes sent */
  totalBytesSent: number;
  /** Send errors count */
  sendErrors: number;
  /** Schema validation errors count */
  schemaValidationErrors: number;
  /** Average send latency in ms */
  averageSendLatency: number;
  /** Last send timestamp */
  lastSendTime?: Date;
  /** Producer uptime in seconds */
  uptimeSeconds: number;
}

/**
 * Main Kafka Producer interface
 */
export interface IKafkaProducer {
  /**
   * Initialize the producer and connect to Kafka
   */
  connect(): Promise<void>;

  /**
   * Send messages to a topic with schema validation
   */
  send(options: ProducerSendOptions): Promise<ProducerSendResult>;

  /**
   * Send a single message to a topic
   */
  sendMessage(
    topic: string,
    message: SchemaValidatedMessage,
    onDelivery?: DeliveryCallback
  ): Promise<RecordMetadata>;

  /**
   * Disconnect from Kafka
   */
  disconnect(): Promise<void>;

  /**
   * Check producer health
   */
  getHealth(): Promise<ProducerHealth>;

  /**
   * Get producer statistics
   */
  getStats(): ProducerStats;

  /**
   * Flush any pending messages
   */
  flush(): Promise<void>;
}

/**
 * Schema Registry service interface
 */
export interface ISchemaRegistryService {
  /**
   * Validate and serialize a message using schema
   */
  validateAndSerialize(
    subject: string,
    value: unknown,
    version?: number
  ): Promise<Buffer>;

  /**
   * Get schema by subject and version
   */
  getSchema(subject: string, version?: number): Promise<unknown>;

  /**
   * Check if schema registry is available
   */
  ping(): Promise<boolean>;

  /**
   * Get all subjects
   */
  getSubjects(): Promise<string[]>;

  /**
   * Get latest schema version for subject
   */
  getLatestVersion(subject: string): Promise<number>;
}

/**
 * Kafka Producer Factory interface
 */
export interface IKafkaProducerFactory {
  /**
   * Create a new Kafka producer instance
   */
  createProducer(config: IKafkaProducerConfig): Promise<IKafkaProducer>;

  /**
   * Create a producer with environment-based configuration
   */
  createProducerFromEnvironment(): Promise<IKafkaProducer>;

  /**
   * Get or create a cached producer instance
   */
  getOrCreateProducer(
    key: string,
    config: IKafkaProducerConfig
  ): Promise<IKafkaProducer>;
}
