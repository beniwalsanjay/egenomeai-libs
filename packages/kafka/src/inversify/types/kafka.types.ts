/**
 * @file Kafka DI Types
 * Dependency injection type symbols for Kafka package
 * Following the categorized type organization pattern
 */

/**
 * Kafka producer types for dependency injection
 */
export const KAFKA_TYPES = {
  IKafkaProducer: Symbol.for('IKafkaProducer'),
  KafkaProducer: Symbol.for('KafkaProducer'),
  IKafkaProducerFactory: Symbol.for('IKafkaProducerFactory'),
  KafkaProducerFactory: Symbol.for('KafkaProducerFactory'),
} as const;

/**
 * Schema Registry types for dependency injection
 */
export const SCHEMA_REGISTRY_TYPES = {
  ISchemaRegistryService: Symbol.for('ISchemaRegistryService'),
  SchemaRegistryService: Symbol.for('SchemaRegistryService'),
  ISchemaValidator: Symbol.for('ISchemaValidator'),
  SchemaValidator: Symbol.for('SchemaValidator'),
  ISchemaCache: Symbol.for('ISchemaCache'),
  SchemaCache: Symbol.for('SchemaCache'),
} as const;

/**
 * Serialization types for dependency injection
 */
export const SERIALIZATION_TYPES = {
  ISerializer: Symbol.for('ISerializer'),
  AvroSerializer: Symbol.for('AvroSerializer'),
  JsonSerializer: Symbol.for('JsonSerializer'),
  ICompressionService: Symbol.for('ICompressionService'),
  SnappyCompressionService: Symbol.for('SnappyCompressionService'),
} as const;

/**
 * Configuration types for dependency injection
 */
export const CONFIG_TYPES = {
  IKafkaConfig: Symbol.for('IKafkaConfig'),
  KafkaConfig: Symbol.for('KafkaConfig'),
  IConfigValidator: Symbol.for('IConfigValidator'),
  ConfigValidator: Symbol.for('ConfigValidator'),
} as const;

/**
 * Service types for dependency injection
 */
export const SERVICE_TYPES = {
  IMessageService: Symbol.for('IMessageService'),
  MessageService: Symbol.for('MessageService'),
  IDeliveryService: Symbol.for('IDeliveryService'),
  DeliveryService: Symbol.for('DeliveryService'),
  IMetricsService: Symbol.for('IMetricsService'),
  MetricsService: Symbol.for('MetricsService'),
} as const;

/**
 * Factory types for dependency injection
 */
export const FACTORY_TYPES = {
  IProducerFactory: Symbol.for('IProducerFactory'),
  ProducerFactory: Symbol.for('ProducerFactory'),
  IConnectionFactory: Symbol.for('IConnectionFactory'),
  ConnectionFactory: Symbol.for('ConnectionFactory'),
} as const;

/**
 * Utility types for dependency injection
 */
export const UTILITY_TYPES = {
  ILogger: Symbol.for('ILogger'),
  Logger: Symbol.for('Logger'),
  IRetryHandler: Symbol.for('IRetryHandler'),
  RetryHandler: Symbol.for('RetryHandler'),
  IHealthChecker: Symbol.for('IHealthChecker'),
  HealthChecker: Symbol.for('HealthChecker'),
} as const;
