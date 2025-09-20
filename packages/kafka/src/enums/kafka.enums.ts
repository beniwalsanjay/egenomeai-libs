/**
 * @file Kafka Enums
 * Enumeration definitions for Kafka operations and configuration
 */

/**
 * Compression types supported by Kafka
 */
export enum CompressionType {
  NONE = 'none',
  GZIP = 'gzip',
  SNAPPY = 'snappy',
  LZ4 = 'lz4',
  ZSTD = 'zstd',
}

/**
 * Schema Registry content types
 */
export enum SchemaType {
  AVRO = 'AVRO',
  JSON = 'JSON',
  PROTOBUF = 'PROTOBUF',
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
  BATCH_SENT = 'batch_sent',
  RETRY_ATTEMPT = 'retry_attempt',
}

/**
 * Kafka error types
 */
export enum KafkaErrorType {
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  SCHEMA_VALIDATION_ERROR = 'SCHEMA_VALIDATION_ERROR',
  SEND_ERROR = 'SEND_ERROR',
  SERIALIZATION_ERROR = 'SERIALIZATION_ERROR',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
}

/**
 * Schema Registry error types
 */
export enum SchemaRegistryErrorType {
  SCHEMA_NOT_FOUND = 'SCHEMA_NOT_FOUND',
  SUBJECT_NOT_FOUND = 'SUBJECT_NOT_FOUND',
  VERSION_NOT_FOUND = 'VERSION_NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SERIALIZATION_ERROR = 'SERIALIZATION_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
}

/**
 * Producer states
 */
export enum ProducerState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTING = 'disconnecting',
  ERROR = 'error',
}

/**
 * Message delivery guarantee levels
 */
export enum DeliveryGuarantee {
  /** Fire and forget - fastest but may lose messages */
  AT_MOST_ONCE = 'at_most_once',
  /** Messages delivered at least once - may have duplicates */
  AT_LEAST_ONCE = 'at_least_once',
  /** Messages delivered exactly once - slowest but safest */
  EXACTLY_ONCE = 'exactly_once',
}

/**
 * Partitioner strategies
 */
export enum PartitionerType {
  /** Round-robin partitioning */
  ROUND_ROBIN = 'round_robin',
  /** Random partitioning */
  RANDOM = 'random',
  /** Sticky partitioning */
  STICKY = 'sticky',
  /** Custom partitioning */
  CUSTOM = 'custom',
}

/**
 * Log levels for Kafka operations
 */
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

/**
 * SASL mechanisms for authentication
 */
export enum SaslMechanism {
  PLAIN = 'plain',
  SCRAM_SHA_256 = 'scram-sha-256',
  SCRAM_SHA_512 = 'scram-sha-512',
  GSSAPI = 'gssapi',
  OAUTHBEARER = 'oauthbearer',
}

/**
 * SSL/TLS protocols
 */
export enum SslProtocol {
  TLS_V1 = 'TLSv1',
  TLS_V1_1 = 'TLSv1.1',
  TLS_V1_2 = 'TLSv1.2',
  TLS_V1_3 = 'TLSv1.3',
}

/**
 * Acknowledgment levels for producer
 */
export enum AckLevel {
  /** No acknowledgment required */
  NONE = 0,
  /** Leader acknowledgment only */
  LEADER = 1,
  /** All in-sync replicas acknowledgment */
  ALL = -1,
}

/**
 * Batch sending strategies
 */
export enum BatchStrategy {
  /** Send immediately when batch is full */
  SIZE_BASED = 'size_based',
  /** Send after time interval */
  TIME_BASED = 'time_based',
  /** Hybrid approach using both size and time */
  HYBRID = 'hybrid',
}

/**
 * Schema evolution compatibility types
 */
export enum CompatibilityType {
  NONE = 'NONE',
  BACKWARD = 'BACKWARD',
  BACKWARD_TRANSITIVE = 'BACKWARD_TRANSITIVE',
  FORWARD = 'FORWARD',
  FORWARD_TRANSITIVE = 'FORWARD_TRANSITIVE',
  FULL = 'FULL',
  FULL_TRANSITIVE = 'FULL_TRANSITIVE',
}

/**
 * Topic cleanup policies
 */
export enum CleanupPolicy {
  DELETE = 'delete',
  COMPACT = 'compact',
  COMPACT_DELETE = 'compact,delete',
}

/**
 * Compression codec preferences
 */
export enum CompressionCodec {
  /** No compression - fastest */
  NONE = 0,
  /** GZIP compression - good compression ratio */
  GZIP = 1,
  /** Snappy compression - balanced speed and compression */
  SNAPPY = 2,
  /** LZ4 compression - fast compression */
  LZ4 = 3,
  /** ZSTD compression - best compression ratio */
  ZSTD = 4,
}
