/**
 * @file Kafka Producer Implementation
 * Enterprise Kafka producer with Schema Registry, Snappy compression, and delivery callbacks
 */

import { injectable, inject } from 'inversify';
import { Kafka, Producer, RecordMetadata } from 'kafkajs';
import type {
  IKafkaProducer,
  IKafkaProducerConfig,
  ISchemaRegistryService,
  ProducerSendOptions,
  ProducerSendResult,
  ProducerHealth,
  ProducerStats,
  SchemaValidatedMessage,
  DeliveryCallback,
} from '../interfaces/producer.interface';
import type { KafkaLogger, ProducerMetrics } from '../types/kafka.types';
import {
  KafkaConnectionError,
  KafkaSendError,
  TimeoutError,
  KafkaErrorFactory,
} from '../core/errors';
import { SCHEMA_REGISTRY_TYPES, UTILITY_TYPES } from '../inversify/types';
import {
  DEFAULT_KAFKA_CONFIG,
  ERROR_MESSAGES,
  MESSAGE_HEADERS,
  CONTENT_TYPES,
} from '../constants/kafka.constants';
import { CompressionType, ProducerEventType } from '../enums/kafka.enums';

/**
 * Enterprise Kafka Producer with Schema Registry integration
 */
@injectable()
export class KafkaProducer implements IKafkaProducer {
  private kafka: Kafka | null = null;
  private producer: Producer | null = null;
  private isConnected = false;
  private metrics: ProducerMetrics = {
    messagesSent: 0,
    bytesSent: 0,
    sendErrors: 0,
    schemaValidationErrors: 0,
    sendLatencyMs: [],
    lastSendTime: new Date(),
    startTime: new Date(),
  };
  private startTime: Date = new Date();

  constructor(
    private config: IKafkaProducerConfig,
    @inject(SCHEMA_REGISTRY_TYPES.ISchemaRegistryService)
    private schemaRegistryService: ISchemaRegistryService,
    @inject(UTILITY_TYPES.ILogger) private logger: KafkaLogger
  ) {
    this.initializeMetrics();
    this.initializeKafka();
  }

  /**
   * Initialize metrics tracking
   */
  private initializeMetrics(): void {
    this.metrics = {
      messagesSent: 0,
      bytesSent: 0,
      sendErrors: 0,
      schemaValidationErrors: 0,
      sendLatencyMs: [],
      startTime: this.startTime,
    };
  }

  /**
   * Initialize Kafka client and producer
   */
  private initializeKafka(): void {
    try {
      const kafkaConfig: any = {
        clientId: this.config.clientId,
        brokers: this.config.brokers,
        retry: this.config.retry || {
          maxRetryTime: 30000,
          initialRetryTime: 300,
          factor: 0.2,
          multiplier: 2,
          retries: 5,
        },
        requestTimeout: this.config.requestTimeout || DEFAULT_KAFKA_CONFIG.REQUEST_TIMEOUT,
      };

      // Add SASL authentication if configured
      if (this.config.sasl) {
        kafkaConfig.sasl = {
          mechanism: this.config.sasl.mechanism,
          username: this.config.sasl.username,
          password: this.config.sasl.password,
          oauthBearerProvider: this.config.sasl.oauthBearerProvider,
        };

        this.logger.info('SASL authentication configured', {
          mechanism: this.config.sasl.mechanism,
          username: this.config.sasl.username ? '[REDACTED]' : 'none',
        });
      }

      // Add SSL/TLS configuration if configured
      if (this.config.ssl) {
        kafkaConfig.ssl = {
          rejectUnauthorized: this.config.ssl.rejectUnauthorized ?? true,
          ca: this.config.ssl.ca,
          cert: this.config.ssl.cert,
          key: this.config.ssl.key,
          passphrase: this.config.ssl.passphrase,
          servername: this.config.ssl.servername,
          checkServerIdentity: this.config.ssl.checkServerIdentity ?? true,
        };

        this.logger.info('SSL/TLS configuration applied', {
          rejectUnauthorized: kafkaConfig.ssl.rejectUnauthorized,
          hasCa: !!this.config.ssl.ca,
          hasCert: !!this.config.ssl.cert,
          hasKey: !!this.config.ssl.key,
          servername: this.config.ssl.servername,
        });
      }

      this.kafka = new Kafka(kafkaConfig);


      this.config.maxWaitTime = this.config.maxWaitTime || DEFAULT_KAFKA_CONFIG.MAX_WAIT_TIME;
      this.config.requestTimeout = this.config.requestTimeout || DEFAULT_KAFKA_CONFIG.REQUEST_TIMEOUT;
      this.config.retry = this.config.retry || DEFAULT_KAFKA_CONFIG.DEFAULT_RETRY_CONFIG;
      this.config.compression =  CompressionType.SNAPPY; // Always use Snappy compression

      this.producer = this.kafka.producer({
        allowAutoTopicCreation: false, // Require explicit topic creation
        transactionTimeout: 30000,
      });

      this.setupEventListeners();

      this.logger.info('Kafka producer initialized', {
        clientId: this.config.clientId,
        brokers: this.config.brokers,
        compression: 'snappy',
      });
    } catch (error) {
      this.logger.error('Failed to initialize Kafka producer', error as Error, {
        clientId: this.config.clientId,
        brokers: this.config.brokers,
      });
      throw KafkaErrorFactory.configurationError(
        'Failed to initialize Kafka producer',
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Set up event listeners for monitoring
   */
  private setupEventListeners(): void {
    if (!this.producer) return;

    this.producer.on('producer.connect', () => {
      this.isConnected = true;
      this.logger.info('Kafka producer connected');
      this.emitEvent(ProducerEventType.CONNECTED, { timestamp: new Date() });
    });

    this.producer.on('producer.disconnect', () => {
      this.isConnected = false;
      this.logger.info('Kafka producer disconnected');
      this.emitEvent(ProducerEventType.DISCONNECTED, { timestamp: new Date() });
    });

    this.producer.on('producer.network.request_timeout', (payload: unknown) => {
      this.logger.warn('Producer request timeout', payload as Record<string, unknown>);
      this.emitEvent(ProducerEventType.RETRY_ATTEMPT, { payload });
    });
  }

  /**
   * Emit producer events for monitoring
   */
  private emitEvent(type: ProducerEventType, data?: Record<string, unknown>): void {
    this.logger.debug('Producer event emitted', { type, data });
  }

  /**
   * Connect to Kafka
   */
  async connect(): Promise<void> {
    if (!this.producer) {
      throw KafkaErrorFactory.configurationError('Producer not initialized');
    }

    if (this.isConnected) {
      this.logger.debug('Producer already connected');
      return;
    }

    try {
      this.logger.info('Connecting to Kafka...');
      await this.producer.connect();
      this.isConnected = true;
      this.logger.info('Successfully connected to Kafka');
    } catch (error) {
      this.logger.error('Failed to connect to Kafka', error as Error);
      throw new KafkaConnectionError(
        `Failed to connect to Kafka: ${(error as Error).message}`,
        { brokers: this.config.brokers, error: (error as Error).message }
      );
    }
  }

  /**
   * Send messages to a topic with schema validation
   */
  async send(options: ProducerSendOptions): Promise<ProducerSendResult> {
    if (!this.isConnected || !this.producer) {
      throw KafkaErrorFactory.connectionError(ERROR_MESSAGES.PRODUCER_NOT_CONNECTED);
    }

    const startTime = Date.now();

    try {
      this.logger.debug('Sending messages', {
        topic: options.topic,
        messageCount: options.messages.length,
      });

      // Validate and serialize all messages
      const serializedMessages = await this.validateAndSerializeMessages(options.messages);

      // Send to Kafka
      const metadata = await this.producer.send({
        topic: options.topic,
        messages: serializedMessages,
        timeout: options.timeout,
      });

      const duration = Date.now() - startTime;
      const result: ProducerSendResult = {
        topic: options.topic,
        messageCount: options.messages.length,
        metadata,
        duration,
      };

      // Update metrics
      this.updateMetrics(options.messages.length, this.calculateMessageSize(serializedMessages), duration);

      // Call delivery callback if provided
      if (options.onDelivery) {
        for (const record of metadata) {
          try {
            await options.onDelivery(record);
          } catch (callbackError) {
            this.logger.warn('Delivery callback error', {
              error: (callbackError as Error).message,
              topic: options.topic,
              partition: record.partition,
              offset: record.offset,
            });
          }
        }
      }

      this.logger.info('Messages sent successfully', {
        topic: options.topic,
        messageCount: options.messages.length,
        duration,
      });

      this.emitEvent(ProducerEventType.MESSAGE_SENT, result as unknown as Record<string, unknown>);

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.metrics.sendErrors++;
      
      this.logger.error('Failed to send messages', error as Error, {
        topic: options.topic,
        messageCount: options.messages.length,
        duration,
      });

      this.emitEvent(ProducerEventType.SEND_ERROR, {
        topic: options.topic,
        error: (error as Error).message,
        duration,
      });

      if (error instanceof Error && error.message.includes('timeout')) {
        throw new TimeoutError(
          `Send operation timed out for topic '${options.topic}'`,
          options.timeout || DEFAULT_KAFKA_CONFIG.REQUEST_TIMEOUT,
          { topic: options.topic, messageCount: options.messages.length }
        );
      }

      throw new KafkaSendError(
        `Failed to send messages to topic '${options.topic}': ${(error as Error).message}`,
        options.topic,
        undefined,
        { error: (error as Error).message, messageCount: options.messages.length }
      );
    }
  }

  /**
   * Send a single message
   */
  async sendMessage(
    topic: string,
    message: SchemaValidatedMessage,
    onDelivery?: DeliveryCallback
  ): Promise<RecordMetadata> {
    const result = await this.send({
      topic,
      messages: [message],
      onDelivery,
    });

    return result.metadata[0];
  }

  /**
   * Validate and serialize messages using Schema Registry
   */
  private async validateAndSerializeMessages(
    messages: SchemaValidatedMessage[]
  ): Promise<Array<{ key?: Buffer | string; value: Buffer; headers?: Record<string, string | Buffer> }>> {
    const serializedMessages: Array<{ key?: Buffer | string; value: Buffer; headers?: Record<string, string | Buffer>; partition?: number; timestamp?: string }> = [];

    for (const message of messages) {
      try {
        // Validate and serialize the message value
        const serializedValue = await this.schemaRegistryService.validateAndSerialize(
          message.subject,
          message.value,
          message.version
        );

        // Prepare headers
          const headers: Record<string, string | Buffer> = {
          ...message.headers,
          [MESSAGE_HEADERS.CONTENT_TYPE]: CONTENT_TYPES.AVRO,
          [MESSAGE_HEADERS.SCHEMA_SUBJECT]: message.subject,
          [MESSAGE_HEADERS.TIMESTAMP]: new Date().toISOString(),
        };

        if (message.version) {
          headers[MESSAGE_HEADERS.SCHEMA_VERSION] = message.version.toString();
        }

        serializedMessages.push({
          key: message.key,
          value: serializedValue,
          headers,
          partition: message.partition,
          timestamp: message.timestamp,
        });
      } catch (error) {
        this.metrics.schemaValidationErrors++;
        this.logger.error('Schema validation failed', error as Error, {
          subject: message.subject,
          version: message.version,
        });

        this.emitEvent(ProducerEventType.SCHEMA_VALIDATION_ERROR, {
          subject: message.subject,
          version: message.version,
          error: (error as Error).message,
        });

        throw error;
      }
    }

    return serializedMessages;
  }

  /**
   * Calculate total message size
   */
  private calculateMessageSize(messages: Array<{ value: Buffer; key?: Buffer | string }>): number {
    return messages.reduce((total, message) => {
      let size = message.value.length;
      if (message.key) {
        size += Buffer.isBuffer(message.key) ? message.key.length : Buffer.byteLength(message.key);
      }
      return total + size;
    }, 0);
  }

  /**
   * Update producer metrics
   */
  private updateMetrics(messageCount: number, bytes: number, latency: number): void {
    this.metrics.messagesSent += messageCount;
    this.metrics.bytesSent += bytes;
    this.metrics.sendLatencyMs.push(latency);
    this.metrics.lastSendTime = new Date();

    // Keep only last 1000 latency measurements
    if (this.metrics.sendLatencyMs.length > 1000) {
      this.metrics.sendLatencyMs = this.metrics.sendLatencyMs.slice(-1000);
    }
  }

  /**
   * Disconnect from Kafka
   */
  async disconnect(): Promise<void> {
    if (!this.producer) {
      return;
    }

    try {
      this.logger.info('Disconnecting from Kafka...');
      await this.producer.disconnect();
      this.isConnected = false;
      this.logger.info('Successfully disconnected from Kafka');
    } catch (error) {
      this.logger.error('Error during disconnect', error as Error);
      throw new KafkaConnectionError(
        `Failed to disconnect from Kafka: ${(error as Error).message}`,
        { error: (error as Error).message }
      );
    }
  }

  /**
   * Get producer health status
   */
  async getHealth(): Promise<ProducerHealth> {
    const health: ProducerHealth = {
      isHealthy: this.isConnected,
      connected: this.isConnected,
      lastSuccessfulSend: this.metrics.lastSendTime,
    };

    if (!this.isConnected) {
      health.error = 'Producer is not connected to Kafka';
    }

    // Check Schema Registry health
    try {
      const schemaRegistryHealthy = await this.schemaRegistryService.ping();
      if (!schemaRegistryHealthy) {
        health.isHealthy = false;
        health.error = 'Schema Registry is not available';
      }
    } catch (error) {
      health.isHealthy = false;
      health.error = `Schema Registry health check failed: ${(error as Error).message}`;
    }

    return health;
  }

  /**
   * Get producer statistics
   */
  getStats(): ProducerStats {
    const averageLatency = this.metrics.sendLatencyMs.length > 0
      ? this.metrics.sendLatencyMs.reduce((sum, latency) => sum + latency, 0) / this.metrics.sendLatencyMs.length
      : 0;

    const uptimeSeconds = Math.floor((Date.now() - this.startTime.getTime()) / 1000);

    return {
      totalMessagesSent: this.metrics.messagesSent,
      totalBytesSent: this.metrics.bytesSent,
      sendErrors: this.metrics.sendErrors,
      schemaValidationErrors: this.metrics.schemaValidationErrors,
      averageSendLatency: Math.round(averageLatency),
      lastSendTime: this.metrics.lastSendTime,
      uptimeSeconds,
    };
  }

  /**
   * Flush any pending messages
   */
  async flush(): Promise<void> {
    if (!this.producer) {
      throw KafkaErrorFactory.configurationError('Producer not initialized');
    }

    try {
      await this.producer.disconnect();
      await this.producer.connect();
      this.logger.debug('Producer flushed successfully');
    } catch (error) {
      this.logger.error('Failed to flush producer', error as Error);
      throw new KafkaConnectionError(
        `Failed to flush producer: ${(error as Error).message}`,
        { error: (error as Error).message }
      );
    }
  }
}
