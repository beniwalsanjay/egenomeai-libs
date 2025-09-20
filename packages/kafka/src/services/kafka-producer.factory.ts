/**
 * @file Kafka Producer Factory
 * Factory for creating and managing Kafka producer instances with security support
 */

import { injectable, inject } from 'inversify';
import type {
  IKafkaProducerFactory,
  IKafkaProducer,
  IKafkaProducerConfig,
  ISchemaRegistryService,
} from '../interfaces/producer.interface';
import type { KafkaEnvironmentConfig, KafkaLogger } from '../types/kafka.types';
import { KafkaProducer } from '../producers/kafka-producer';
import { KafkaErrorFactory } from '../core/errors';
import { UTILITY_TYPES, SCHEMA_REGISTRY_TYPES } from '../inversify/types';
import { container } from '../inversify/ioc';
import {
  DEFAULT_KAFKA_CONFIG,
} from '../constants/kafka.constants';
import {
  loadCertificateContent,
  validateSaslConfig,
  validateSslConfig,
  parseBooleanEnv,
  SECURITY_CONSTANTS,
} from '../utils/security';

/**
 * Producer cache entry
 */
interface ProducerCacheEntry {
  producer: IKafkaProducer;
  config: IKafkaProducerConfig;
  createdAt: Date;
  lastUsed: Date;
}

/**
 * Kafka Producer Factory implementation with security support
 */
@injectable()
export class KafkaProducerFactory implements IKafkaProducerFactory {
  private producerCache = new Map<string, ProducerCacheEntry>();
  private readonly maxCacheSize = 50;
  private readonly maxCacheAge = 30 * 60 * 1000; // 30 minutes

  constructor(
    @inject(UTILITY_TYPES.ILogger) private logger: KafkaLogger
  ) {
    this.setupCacheCleanup();
  }

  /**
   * Create a new Kafka producer instance
   */
  async createProducer(config: IKafkaProducerConfig): Promise<IKafkaProducer> {
    this.validateConfig(config);

    try {
      this.logger.info('Creating new Kafka producer', {
        clientId: config.clientId,
        brokers: config.brokers,
        schemaRegistryUrl: config.schemaRegistryUrl,
        hasSasl: !!config.sasl,
        hasSsl: !!config.ssl,
      });

      // Get services from the DI container
      const schemaRegistryService = container.get<ISchemaRegistryService>(
        SCHEMA_REGISTRY_TYPES.ISchemaRegistryService
      );
      const logger = container.get<KafkaLogger>(UTILITY_TYPES.ILogger);

      // Create producer instance directly
      const producer = new KafkaProducer(config, schemaRegistryService, logger);

      // Connect to Kafka
      await producer.connect();

      this.logger.info('Kafka producer created and connected successfully', {
        clientId: config.clientId,
      });

      return producer;
    } catch (error) {
      this.logger.error('Failed to create Kafka producer', error as Error, {
        clientId: config.clientId,
        brokers: config.brokers,
      });

      throw KafkaErrorFactory.configurationError(
        `Failed to create Kafka producer: ${(error as Error).message}`,
        { clientId: config.clientId, brokers: config.brokers }
      );
    }
  }

  /**
   * Create a Kafka producer from environment variables
   */
  async createProducerFromEnvironment(): Promise<IKafkaProducer> {
    const config = this.loadConfigFromEnvironment();
    return this.createProducer(config);
  }

  /**
   * Get or create a cached Kafka producer
   */
  async getOrCreateProducer(
    key: string,
    config: IKafkaProducerConfig
  ): Promise<IKafkaProducer> {
    // Check cache first
    const cached = this.producerCache.get(key);
    if (cached && this.isCacheEntryValid(cached)) {
      cached.lastUsed = new Date();
      return cached.producer;
    }

    // Create new producer
    const producer = await this.createProducer(config);
    this.cacheProducer(key, producer, config);
    return producer;
  }

  /**
   * Validate producer configuration
   */
  private validateConfig(config: IKafkaProducerConfig): void {
    if (!config.brokers || config.brokers.length === 0) {
      throw KafkaErrorFactory.configurationError(
        'Brokers must be provided and cannot be empty'
      );
    }

    if (!config.clientId) {
      throw KafkaErrorFactory.configurationError(
        'Client ID must be provided'
      );
    }

    if (!config.schemaRegistryUrl) {
      throw KafkaErrorFactory.configurationError(
        'Schema Registry URL must be provided'
      );
    }

    // Validate broker format
    for (const broker of config.brokers) {
      if (typeof broker !== 'string' || !broker.includes(':')) {
        throw KafkaErrorFactory.configurationError(
          `Invalid broker format: ${broker}. Expected format: 'host:port'`
        );
      }
    }

    // Validate Schema Registry URL format
    try {
      new URL(config.schemaRegistryUrl);
    } catch (error) {
      throw KafkaErrorFactory.configurationError(
        'Invalid Schema Registry URL format'
      );
    }

    // Validate SASL configuration
    if (config.sasl) {
      try {
        validateSaslConfig(config.sasl);
      } catch (error) {
        throw KafkaErrorFactory.configurationError(
          `SASL configuration error: ${(error as Error).message}`
        );
      }
    }

    // Validate SSL configuration
    if (config.ssl) {
      try {
        validateSslConfig(config.ssl);
      } catch (error) {
        throw KafkaErrorFactory.configurationError(
          `SSL configuration error: ${(error as Error).message}`
        );
      }
    }
  }

  /**
   * Load configuration from environment variables with security support
   */
  private loadConfigFromEnvironment(): IKafkaProducerConfig {
    const env = process.env as KafkaEnvironmentConfig;

    if (!env.KAFKA_BROKERS) {
      throw KafkaErrorFactory.configurationError(
        'KAFKA_BROKERS environment variable is required'
      );
    }

    if (!env.SCHEMA_REGISTRY_URL) {
      throw KafkaErrorFactory.configurationError(
        'SCHEMA_REGISTRY_URL environment variable is required'
      );
    }

    const brokers = env.KAFKA_BROKERS.split(',').map(broker => broker.trim());
    const clientId = env.KAFKA_CLIENT_ID || `${DEFAULT_KAFKA_CONFIG.CLIENT_ID_PREFIX}-${Date.now()}`;

    const config: IKafkaProducerConfig = {
      brokers,
      clientId,
      schemaRegistryUrl: env.SCHEMA_REGISTRY_URL,
      requestTimeout: env.KAFKA_REQUEST_TIMEOUT ? parseInt(env.KAFKA_REQUEST_TIMEOUT, 10) : undefined,
      maxWaitTime: env.KAFKA_MAX_WAIT_TIME ? parseInt(env.KAFKA_MAX_WAIT_TIME, 10) : undefined,
      compression: 'snappy',
    };

    // Load SASL configuration from environment
    if (env.KAFKA_SASL_MECHANISM) {
      config.sasl = {
        mechanism: env.KAFKA_SASL_MECHANISM as any,
        username: env.KAFKA_SASL_USERNAME,
        password: env.KAFKA_SASL_PASSWORD,
      };

      this.logger.info('SASL configuration loaded from environment', {
        mechanism: config.sasl.mechanism,
        hasUsername: !!config.sasl.username,
        hasPassword: !!config.sasl.password,
      });
    }

    // Load SSL configuration from environment
    if (env.KAFKA_SSL_CA || env.KAFKA_SSL_CERT || env.KAFKA_SSL_KEY || env.KAFKA_SSL_REJECT_UNAUTHORIZED) {
      config.ssl = {
        rejectUnauthorized: parseBooleanEnv(env.KAFKA_SSL_REJECT_UNAUTHORIZED, SECURITY_CONSTANTS.DEFAULT_SSL_REJECT_UNAUTHORIZED),
        ca: env.KAFKA_SSL_CA ? loadCertificateContent(env.KAFKA_SSL_CA, this.logger) : undefined,
        cert: env.KAFKA_SSL_CERT ? loadCertificateContent(env.KAFKA_SSL_CERT, this.logger) : undefined,
        key: env.KAFKA_SSL_KEY ? loadCertificateContent(env.KAFKA_SSL_KEY, this.logger) : undefined,
        passphrase: env.KAFKA_SSL_PASSPHRASE,
        servername: env.KAFKA_SSL_SERVERNAME,
        checkServerIdentity: parseBooleanEnv(env.KAFKA_SSL_CHECK_SERVER_IDENTITY, SECURITY_CONSTANTS.DEFAULT_SSL_CHECK_SERVER_IDENTITY),
      };

      this.logger.info('SSL/TLS configuration loaded from environment', {
        rejectUnauthorized: config.ssl.rejectUnauthorized,
        hasCa: !!config.ssl.ca,
        hasCert: !!config.ssl.cert,
        hasKey: !!config.ssl.key,
        servername: config.ssl.servername,
        checkServerIdentity: config.ssl.checkServerIdentity,
      });
    }

    // Set up Schema Registry authentication
    if (env.SCHEMA_REGISTRY_USERNAME && env.SCHEMA_REGISTRY_PASSWORD) {
      config.schemaRegistryAuth = {
        username: env.SCHEMA_REGISTRY_USERNAME,
        password: env.SCHEMA_REGISTRY_PASSWORD,
      };
    } else if (env.SCHEMA_REGISTRY_API_KEY && env.SCHEMA_REGISTRY_API_SECRET) {
      config.schemaRegistryAuth = {
        apiKey: env.SCHEMA_REGISTRY_API_KEY,
        apiSecret: env.SCHEMA_REGISTRY_API_SECRET,
      };
    }

    // Set up retry configuration
    if (env.KAFKA_RETRIES) {
      config.retry = {
        retries: parseInt(env.KAFKA_RETRIES, 10),
        maxRetryTime: 30000,
        initialRetryTime: 300,
        factor: 0.2,
        multiplier: 2,
      };
    }

    this.logger.info('Loaded Kafka configuration from environment', {
      brokers: brokers.length,
      clientId,
      hasSchemaRegistryAuth: !!config.schemaRegistryAuth,
      hasSasl: !!config.sasl,
      hasSsl: !!config.ssl,
    });

    return config;
  }

  /**
   * Cache a producer instance
   */
  private cacheProducer(
    key: string,
    producer: IKafkaProducer,
    config: IKafkaProducerConfig
  ): void {
    // Clean cache if too large
    if (this.producerCache.size >= this.maxCacheSize) {
      this.cleanupCache();
    }

    this.producerCache.set(key, {
      producer,
      config,
      createdAt: new Date(),
      lastUsed: new Date(),
    });
  }

  /**
   * Check if cache entry is valid
   */
  private isCacheEntryValid(entry: ProducerCacheEntry): boolean {
    const now = Date.now();
    const age = now - entry.createdAt.getTime();
    return age < this.maxCacheAge;
  }

  /**
   * Setup cache cleanup
   */
  private setupCacheCleanup(): void {
    const cleanupInterval = 10 * 60 * 1000; // 10 minutes
    setInterval(() => {
      this.cleanupCache();
    }, cleanupInterval);
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.producerCache.entries()) {
      const age = now - entry.createdAt.getTime();
      if (age > this.maxCacheAge) {
        // Disconnect producer before removing from cache
        entry.producer.disconnect().catch(error => {
          this.logger.warn('Failed to disconnect cached producer', { key, error: error.message });
        });
        this.producerCache.delete(key);
      }
    }
  }
}