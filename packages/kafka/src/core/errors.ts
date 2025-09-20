/**
 * @file Kafka Error Classes and Types
 * Comprehensive error handling for Kafka operations
 */

import { KafkaErrorType, SchemaRegistryErrorType } from '../enums/kafka.enums';

/**
 * Base eGenome error interface
 */
export interface EGenomeError extends Error {
  readonly code: string;
  readonly details?: Record<string, unknown>;
  readonly retryable?: boolean;
  readonly timestamp: Date;
}

/**
 * Base Kafka error class
 */
export abstract class BaseKafkaError extends Error implements EGenomeError {
  public readonly timestamp: Date = new Date();

  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
    public readonly retryable: boolean = false
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Convert error to JSON for logging/serialization
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      details: this.details,
      retryable: this.retryable,
      timestamp: this.timestamp.toISOString(),
      stack: this.stack,
    };
  }
}

/**
 * Kafka connection errors
 */
export class KafkaConnectionError extends BaseKafkaError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, KafkaErrorType.CONNECTION_ERROR, details, true);
  }
}

/**
 * Schema validation errors
 */
export class SchemaValidationError extends BaseKafkaError {
  constructor(
    message: string, 
    public readonly subject: string,
    public readonly version?: number,
    details?: Record<string, unknown>
  ) {
    super(message, KafkaErrorType.SCHEMA_VALIDATION_ERROR, { subject, version, ...details }, false);
  }
}

/**
 * Message send errors
 */
export class KafkaSendError extends BaseKafkaError {
  constructor(
    message: string,
    public readonly topic: string,
    public readonly partition?: number,
    details?: Record<string, unknown>
  ) {
    super(message, KafkaErrorType.SEND_ERROR, { topic, partition, ...details }, true);
  }
}

/**
 * Serialization errors
 */
export class SerializationError extends BaseKafkaError {
  constructor(
    message: string,
    public readonly subject: string,
    public readonly version?: number,
    details?: Record<string, unknown>
  ) {
    super(message, KafkaErrorType.SERIALIZATION_ERROR, { subject, version, ...details }, false);
  }
}

/**
 * Configuration errors
 */
export class ConfigurationError extends BaseKafkaError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, KafkaErrorType.CONFIGURATION_ERROR, details, false);
  }
}

/**
 * Timeout errors
 */
export class TimeoutError extends BaseKafkaError {
  constructor(
    message: string,
    public readonly timeoutMs: number,
    details?: Record<string, unknown>
  ) {
    super(message, KafkaErrorType.TIMEOUT_ERROR, { timeoutMs, ...details }, true);
  }
}

/**
 * Authentication errors
 */
export class AuthenticationError extends BaseKafkaError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, KafkaErrorType.AUTHENTICATION_ERROR, details, false);
  }
}

/**
 * Authorization errors
 */
export class AuthorizationError extends BaseKafkaError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, KafkaErrorType.AUTHORIZATION_ERROR, details, false);
  }
}

/**
 * Schema Registry specific errors
 */
export class SchemaRegistryError extends BaseKafkaError {
  constructor(
    message: string,
    public readonly registryCode: SchemaRegistryErrorType,
    details?: Record<string, unknown>
  ) {
    super(message, registryCode, details, false);
  }
}

/**
 * Schema not found error
 */
export class SchemaNotFoundError extends SchemaRegistryError {
  constructor(
    public readonly subject: string,
    public readonly version?: number
  ) {
    super(
      `Schema not found for subject '${subject}'${version ? ` version ${version}` : ''}`,
      SchemaRegistryErrorType.SCHEMA_NOT_FOUND,
      { subject, version }
    );
  }
}

/**
 * Subject not found error
 */
export class SubjectNotFoundError extends SchemaRegistryError {
  constructor(public readonly subject: string) {
    super(
      `Subject '${subject}' not found`,
      SchemaRegistryErrorType.SUBJECT_NOT_FOUND,
      { subject }
    );
  }
}

/**
 * Version not found error
 */
export class VersionNotFoundError extends SchemaRegistryError {
  constructor(
    public readonly subject: string,
    public readonly version: number
  ) {
    super(
      `Version ${version} not found for subject '${subject}'`,
      SchemaRegistryErrorType.VERSION_NOT_FOUND,
      { subject, version }
    );
  }
}

/**
 * Error factory functions
 */
export class KafkaErrorFactory {
  /**
   * Create a connection error
   */
  static connectionError(message: string, details?: Record<string, unknown>): KafkaConnectionError {
    return new KafkaConnectionError(message, details);
  }

  /**
   * Create a schema validation error
   */
  static schemaValidationError(
    message: string,
    subject: string,
    version?: number,
    details?: Record<string, unknown>
  ): SchemaValidationError {
    return new SchemaValidationError(message, subject, version, details);
  }

  /**
   * Create a send error
   */
  static sendError(
    message: string,
    topic: string,
    partition?: number,
    details?: Record<string, unknown>
  ): KafkaSendError {
    return new KafkaSendError(message, topic, partition, details);
  }

  /**
   * Create a serialization error
   */
  static serializationError(
    message: string,
    subject: string,
    version?: number,
    details?: Record<string, unknown>
  ): SerializationError {
    return new SerializationError(message, subject, version, details);
  }

  /**
   * Create a configuration error
   */
  static configurationError(message: string, details?: Record<string, unknown>): ConfigurationError {
    return new ConfigurationError(message, details);
  }

  /**
   * Create a timeout error
   */
  static timeoutError(
    message: string,
    timeoutMs: number,
    details?: Record<string, unknown>
  ): TimeoutError {
    return new TimeoutError(message, timeoutMs, details);
  }

  /**
   * Create a schema not found error
   */
  static schemaNotFoundError(subject: string, version?: number): SchemaNotFoundError {
    return new SchemaNotFoundError(subject, version);
  }

  /**
   * Create a subject not found error
   */
  static subjectNotFoundError(subject: string): SubjectNotFoundError {
    return new SubjectNotFoundError(subject);
  }

  /**
   * Create a version not found error
   */
  static versionNotFoundError(subject: string, version: number): VersionNotFoundError {
    return new VersionNotFoundError(subject, version);
  }
}

/**
 * Type guards for error types
 */
export function isKafkaError(error: unknown): error is BaseKafkaError {
  return error instanceof BaseKafkaError;
}

/**
 *
 */
export function isConnectionError(error: unknown): error is KafkaConnectionError {
  return error instanceof KafkaConnectionError;
}

/**
 *
 */
export function isSchemaValidationError(error: unknown): error is SchemaValidationError {
  return error instanceof SchemaValidationError;
}

/**
 *
 */
export function isSendError(error: unknown): error is KafkaSendError {
  return error instanceof KafkaSendError;
}

/**
 *
 */
export function isSerializationError(error: unknown): error is SerializationError {
  return error instanceof SerializationError;
}

/**
 *
 */
export function isConfigurationError(error: unknown): error is ConfigurationError {
  return error instanceof ConfigurationError;
}

/**
 *
 */
export function isTimeoutError(error: unknown): error is TimeoutError {
  return error instanceof TimeoutError;
}

/**
 *
 */
export function isSchemaRegistryError(error: unknown): error is SchemaRegistryError {
  return error instanceof SchemaRegistryError;
}

/**
 *
 */
export function isSchemaNotFoundError(error: unknown): error is SchemaNotFoundError {
  return error instanceof SchemaNotFoundError;
}

/**
 *
 */
export function isRetryableError(error: unknown): boolean {
  return isKafkaError(error) && error.retryable;
}

/**
 * Error code constants
 */
export const ERROR_CODES = {
  // Kafka errors
  CONNECTION_ERROR: KafkaErrorType.CONNECTION_ERROR,
  SCHEMA_VALIDATION_ERROR: KafkaErrorType.SCHEMA_VALIDATION_ERROR,
  SEND_ERROR: KafkaErrorType.SEND_ERROR,
  SERIALIZATION_ERROR: KafkaErrorType.SERIALIZATION_ERROR,
  CONFIGURATION_ERROR: KafkaErrorType.CONFIGURATION_ERROR,
  TIMEOUT_ERROR: KafkaErrorType.TIMEOUT_ERROR,
  AUTHENTICATION_ERROR: KafkaErrorType.AUTHENTICATION_ERROR,
  AUTHORIZATION_ERROR: KafkaErrorType.AUTHORIZATION_ERROR,

  // Schema Registry errors
  SCHEMA_NOT_FOUND: SchemaRegistryErrorType.SCHEMA_NOT_FOUND,
  SUBJECT_NOT_FOUND: SchemaRegistryErrorType.SUBJECT_NOT_FOUND,
  VERSION_NOT_FOUND: SchemaRegistryErrorType.VERSION_NOT_FOUND,
  REGISTRY_VALIDATION_ERROR: SchemaRegistryErrorType.VALIDATION_ERROR,
  REGISTRY_SERIALIZATION_ERROR: SchemaRegistryErrorType.SERIALIZATION_ERROR,
  REGISTRY_NETWORK_ERROR: SchemaRegistryErrorType.NETWORK_ERROR,
  REGISTRY_AUTHENTICATION_ERROR: SchemaRegistryErrorType.AUTHENTICATION_ERROR,
} as const;
