/**
 * @file Kafka Module
 * 
 * Consolidated ContainerModule for kafka package that can be imported
 * and loaded directly with all bindings intact for distributed systems.
 */

import { ContainerModule, type interfaces } from 'inversify';
import {
  KAFKA_TYPES,
  SCHEMA_REGISTRY_TYPES,
  FACTORY_TYPES,
  CONFIG_TYPES,
  UTILITY_TYPES,
} from './types';
import type {
  IKafkaProducer,
  IKafkaProducerFactory,
  ISchemaRegistryService,
} from '../interfaces/producer.interface';
import type { KafkaLogger, SchemaRegistryConfig } from '../types/kafka.types';
import { KafkaProducer } from '../producers/kafka-producer';
import { KafkaProducerFactory } from '../services/kafka-producer.factory';
import { SchemaRegistryService } from '../services/schema-registry.service';
import { 
  ConsoleKafkaLogger, 
  NoOpKafkaLogger 
} from '../utils/logger';
import { LogLevel } from '../enums/kafka.enums';

/**
 * Kafka module with all bindings
 */
export const kafkaContainerModule = new ContainerModule((bind: interfaces.Bind) => {
  // Producer bindings
  bind<IKafkaProducer>(KAFKA_TYPES.IKafkaProducer).to(KafkaProducer).inTransientScope();
  bind<KafkaProducer>(KAFKA_TYPES.KafkaProducer).to(KafkaProducer).inTransientScope();

  // Factory bindings
  bind<IKafkaProducerFactory>(KAFKA_TYPES.IKafkaProducerFactory).to(KafkaProducerFactory).inSingletonScope();
  bind<KafkaProducerFactory>(KAFKA_TYPES.KafkaProducerFactory).to(KafkaProducerFactory).inSingletonScope();
  bind<IKafkaProducerFactory>(FACTORY_TYPES.IProducerFactory).to(KafkaProducerFactory).inSingletonScope();

  // Schema Registry bindings
  bind<ISchemaRegistryService>(SCHEMA_REGISTRY_TYPES.ISchemaRegistryService).to(SchemaRegistryService).inSingletonScope();
  bind<SchemaRegistryService>(SCHEMA_REGISTRY_TYPES.SchemaRegistryService).to(SchemaRegistryService).inSingletonScope();

  // Logger bindings
  bind<KafkaLogger>(UTILITY_TYPES.ILogger)
    .toDynamicValue((_context: interfaces.Context) => {
      // Check for environment variable or debug mode
      const logLevel = (process.env.KAFKA_LOG_LEVEL as LogLevel) || LogLevel.INFO;
      
      if (process.env.KAFKA_SILENT === 'true' || process.env.NODE_ENV === 'test') {
        return new NoOpKafkaLogger();
      }
      
      return new ConsoleKafkaLogger(logLevel);
    })
    .inSingletonScope();

  // Configuration bindings
  bind<SchemaRegistryConfig>(CONFIG_TYPES.IKafkaConfig)
    .toDynamicValue((_context: interfaces.Context) => {
      // Default Schema Registry configuration
      return {
        url: process.env.SCHEMA_REGISTRY_URL || 'http://localhost:8081',
        timeout: parseInt(process.env.SCHEMA_REGISTRY_TIMEOUT || '5000', 10),
        cacheSize: parseInt(process.env.SCHEMA_REGISTRY_CACHE_SIZE || '1000', 10),
        auth: process.env.SCHEMA_REGISTRY_USERNAME && process.env.SCHEMA_REGISTRY_PASSWORD 
          ? {
              username: process.env.SCHEMA_REGISTRY_USERNAME,
              password: process.env.SCHEMA_REGISTRY_PASSWORD,
            }
          : process.env.SCHEMA_REGISTRY_API_KEY && process.env.SCHEMA_REGISTRY_API_SECRET
          ? {
              apiKey: process.env.SCHEMA_REGISTRY_API_KEY,
              apiSecret: process.env.SCHEMA_REGISTRY_API_SECRET,
            }
          : undefined,
      };
    })
    .inSingletonScope();
});
