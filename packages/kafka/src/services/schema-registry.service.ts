/**
 * @file Schema Registry Service
 * Enterprise Schema Registry integration with validation and caching
 */

import { injectable, inject } from 'inversify';
import { SchemaRegistry } from '@kafkajs/confluent-schema-registry';
import type { ISchemaRegistryService } from '../interfaces/producer.interface';
import type { SchemaRegistryConfig, KafkaLogger } from '../types/kafka.types';
import {
  SchemaRegistryError,
  SchemaNotFoundError,
  SubjectNotFoundError,
  VersionNotFoundError,
  KafkaErrorFactory,
} from '../core/errors';
import { UTILITY_TYPES, CONFIG_TYPES } from '../inversify/types';
import {
  ERROR_MESSAGES,
} from '../constants/kafka.constants';

/**
 * Schema cache entry
 */
interface SchemaCacheEntry {
  schema: unknown;
  version: number;
  timestamp: Date;
}

/**
 * Schema Registry service implementation with caching and validation
 */
@injectable()
export class SchemaRegistryService implements ISchemaRegistryService {
  private schemaRegistry: SchemaRegistry | null = null;
  private schemaCache = new Map<string, SchemaCacheEntry>();
  private isConnected = false;

  constructor(
    @inject(CONFIG_TYPES.IKafkaConfig) private config: SchemaRegistryConfig,
    @inject(UTILITY_TYPES.ILogger) private logger: KafkaLogger
  ) {
    this.initializeSchemaRegistry();
  }

  /**
   * Initialize Schema Registry client
   */
  private initializeSchemaRegistry(): void {
    try {
      const registryConfig = {
        host: this.config.url,
        auth: this.config.auth,
        clientId: 'egenome-kafka-schema-registry',
      };

      this.schemaRegistry = new SchemaRegistry(registryConfig);
      this.isConnected = true;
      
      this.logger.info('Schema Registry initialized', {
        url: this.config.url,
        authType: this.config.auth ? Object.keys(this.config.auth)[0] : 'none',
      });
    } catch (error) {
      this.logger.error('Failed to initialize Schema Registry', error as Error, {
        url: this.config.url,
      });
      throw KafkaErrorFactory.configurationError(
        'Failed to initialize Schema Registry',
        { url: this.config.url, error: (error as Error).message }
      );
    }
  }

  /**
   * Validate and serialize a message using schema
   */
  async validateAndSerialize(
    subject: string,
    value: unknown,
    version?: number
  ): Promise<Buffer> {
    if (!this.schemaRegistry) {
      throw KafkaErrorFactory.configurationError(ERROR_MESSAGES.SCHEMA_REGISTRY_UNAVAILABLE);
    }

    try {
      this.logger.debug('Validating and serializing message', {
        subject,
        version,
        valueType: typeof value,
      });

      // Get schema ID and serialize
      const schemaId = await this.getSchemaId(subject, version);
      const serializedData = await this.schemaRegistry.encode(schemaId, value);

      this.logger.debug('Message validated and serialized successfully', {
        subject,
        version,
        serializedSize: serializedData.length,
      });

      return serializedData;
    } catch (error) {
      this.logger.error('Schema validation failed', error as Error, {
        subject,
        version,
        valueType: typeof value,
      });

      if (error instanceof SchemaRegistryError) {
        throw error;
      }

      throw KafkaErrorFactory.schemaValidationError(
        `Schema validation failed for subject '${subject}': ${(error as Error).message}`,
        subject,
        version,
        { originalError: (error as Error).message }
      );
    }
  }

  /**
   * Get schema by subject and version
   */
  async getSchema(subject: string, version?: number): Promise<unknown> {
    if (!this.schemaRegistry) {
      throw KafkaErrorFactory.configurationError(ERROR_MESSAGES.SCHEMA_REGISTRY_UNAVAILABLE);
    }

    try {
      const schemaId = await this.getSchemaId(subject, version);
      return await this.schemaRegistry.getSchema(schemaId);
    } catch (error) {
      this.logger.error('Failed to get schema', error as Error, {
        subject,
        version,
      });

      if (error instanceof SchemaRegistryError) {
        throw error;
      }

      throw KafkaErrorFactory.schemaNotFoundError(subject, version);
    }
  }

  /**
   * Get schema ID for a subject and version
   */
  private async getSchemaId(subject: string, version?: number): Promise<number> {
    if (!this.schemaRegistry) {
      throw KafkaErrorFactory.configurationError(ERROR_MESSAGES.SCHEMA_REGISTRY_UNAVAILABLE);
    }

    try {
      if (version) {
        return await this.schemaRegistry.getRegistryId(subject, version);
      } else {
        return await this.schemaRegistry.getLatestSchemaId(subject);
      }
    } catch (error) {
      const errorMessage = (error as Error).message;
      
      if (errorMessage.includes('Subject not found')) {
        throw new SubjectNotFoundError(subject);
      }
      
      if (errorMessage.includes('Version not found')) {
        throw new VersionNotFoundError(subject, version!);
      }

      throw new SchemaNotFoundError(subject, version);
    }
  }

  /**
   * Check if schema registry is available
   */
  async ping(): Promise<boolean> {
    if (!this.schemaRegistry) {
      return false;
    }

    try {
      // Try to get subjects as a health check using the correct API
      const response = await (this.schemaRegistry as any).api.Subject.all();
      return Array.isArray(response);
    } catch (error) {
      this.logger.warn('Schema Registry ping failed', {
        error: (error as Error).message,
      });
      return false;
    }
  }

  /**
   * Get all subjects
   */
  async getSubjects(): Promise<string[]> {
    if (!this.schemaRegistry) {
      throw KafkaErrorFactory.configurationError(ERROR_MESSAGES.SCHEMA_REGISTRY_UNAVAILABLE);
    }

    try {
      // Use the API directly as getSubjects might not be available
      const response = await (this.schemaRegistry as any).api.Subject.all();
      const subjects = Array.isArray(response) ? response : [];
      
      this.logger.debug('Retrieved subjects from Schema Registry', {
        count: subjects.length,
        subjects: subjects.slice(0, 10), // Log first 10 for debugging
      });
      return subjects;
    } catch (error) {
      this.logger.error('Failed to get subjects', error as Error);
      throw KafkaErrorFactory.configurationError(
        'Failed to get subjects from Schema Registry',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get latest schema version for subject
   */
  async getLatestVersion(subject: string): Promise<number> {
    if (!this.schemaRegistry) {
      throw KafkaErrorFactory.configurationError(ERROR_MESSAGES.SCHEMA_REGISTRY_UNAVAILABLE);
    }

    try {
      const schemaId = await this.schemaRegistry.getLatestSchemaId(subject);
      this.logger.debug('Retrieved latest version', {
        subject,
        schemaId,
      });
      return schemaId;
    } catch (error) {
      this.logger.error('Failed to get latest version', error as Error, { subject });
      
      if ((error as Error).message.includes('Subject not found')) {
        throw new SubjectNotFoundError(subject);
      }
      
      throw KafkaErrorFactory.schemaNotFoundError(subject);
    }
  }

  /**
   * Clear schema cache
   */
  clearCache(): void {
    this.schemaCache.clear();
    this.logger.info('Schema cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.schemaCache.size,
      keys: Array.from(this.schemaCache.keys()),
    };
  }

  /**
   * Disconnect from Schema Registry
   */
  async disconnect(): Promise<void> {
    this.isConnected = false;
    this.clearCache();
    this.logger.info('Schema Registry service disconnected');
  }
}