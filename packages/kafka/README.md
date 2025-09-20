# @egenomeai-libs/kafka

[![npm version](https://badge.fury.io/js/@egenomeai-libs/kafka.svg)](https://badge.fury.io/js/@egenomeai-libs/kafka)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Enterprise-grade Kafka producer library with mandatory schema validation, always-on Snappy compression, and delivery acknowledgment callbacks. Built with SOLID principles and comprehensive TypeScript support.

## 🚀 Features

### Core Features
- **📋 Mandatory Schema Validation**: All messages validated using Confluent Schema Registry
- **🗜️ Always-on Snappy Compression**: Every message automatically compressed for optimal performance  
- **✅ Delivery Acknowledgment Callbacks**: Reliable message delivery confirmation with metadata
- **🏗️ SOLID Principles Architecture**: Clean, maintainable, and scalable code structure
- **💉 InversifyJS Support**: Complete dependency injection with categorized type organization
- **📘 100% TypeScript**: Strict typing with zero `any` types throughout

### Enterprise Features
- **🔄 Result Pattern**: Functional error handling with explicit error types
- **🏭 Factory Patterns**: Producer creation and management with caching
- **📊 Health Monitoring**: Producer health checks and performance statistics
- **⚙️ Environment Configuration**: Configuration from environment variables
- **🧪 Comprehensive Testing**: Robust test coverage with production-grade mocking
- **📈 Performance Metrics**: Detailed statistics and monitoring capabilities

## 📦 Installation

```bash
npm install @egenomeai-libs/kafka
```

### Optional Dependencies

```bash
# For Kafka support
npm install kafkajs @kafkajs/confluent-schema-registry snappyjs
```

## 🏁 Quick Start

### Basic Usage

```typescript
import { createKafkaProducer, CompressionType } from '@egenomeai-libs/kafka';

const producer = await createKafkaProducer({
  brokers: ['localhost:9092'],
  clientId: 'my-service',
  schemaRegistryUrl: 'http://localhost:8081',
  compression: CompressionType.SNAPPY, // Always enabled
});

// Send message with schema validation
await producer.send({
  topic: 'user-events',
  messages: [
    {
      subject: 'user-event-value', // Schema Registry subject
      value: { 
        userId: '123', 
        event: 'user_created',
        timestamp: new Date().toISOString()
      },
      key: 'user-123',
      headers: { 'correlation-id': 'abc123' }
    },
  ],
  onDelivery: (metadata) => {
    console.log('Message delivered:', metadata);
  },
});
```

### Environment-based Configuration

```typescript
import { createKafkaProducerFromEnvironment } from '@egenomeai-libs/kafka';

// Uses environment variables:
// KAFKA_BROKERS=localhost:9092,localhost:9093
// SCHEMA_REGISTRY_URL=http://localhost:8081
// KAFKA_CLIENT_ID=my-service

const producer = await createKafkaProducerFromEnvironment();
```

### Development and Production Setup

```typescript
import { 
  setupDevelopmentKafka, 
  setupProductionKafka 
} from '@egenomeai-libs/kafka';

// Development setup with sensible defaults
const devProducer = await setupDevelopmentKafka({
  brokers: ['localhost:9092'],
  schemaRegistryUrl: 'http://localhost:8081',
});

// Production setup with authentication
const prodProducer = await setupProductionKafka({
  brokers: ['kafka1.prod.com:9092', 'kafka2.prod.com:9092'],
  clientId: 'prod-service',
  schemaRegistryUrl: 'https://schema-registry.prod.com',
  schemaRegistryAuth: {
    username: process.env.SCHEMA_REGISTRY_USERNAME,
    password: process.env.SCHEMA_REGISTRY_PASSWORD,
  },
});
```

## 🔧 Advanced Usage

### Dependency Injection

```typescript
import 'reflect-metadata';
import { 
  container,
  KAFKA_TYPES,
  type IKafkaProducer,
  type IKafkaProducerFactory
} from '@egenomeai-libs/kafka';
import { injectable, inject } from 'inversify';

@injectable()
class EventService {
  constructor(
    @inject(KAFKA_TYPES.IKafkaProducer) private producer: IKafkaProducer,
    @inject(KAFKA_TYPES.IKafkaProducerFactory) private factory: IKafkaProducerFactory
  ) {}
  
  async publishUserEvent(userId: string, event: string, data: any): Promise<void> {
    await this.producer.send({
      topic: 'user-events',
      messages: [{
        subject: 'user-event-value',
        value: { userId, event, data, timestamp: new Date().toISOString() },
        key: userId,
      }],
      onDelivery: (metadata) => {
        console.log(`Event ${event} for user ${userId} delivered:`, metadata);
      },
    });
  }
}

// Use with container
const eventService = container.get<EventService>(EventService);
```

### Error Handling with Result Pattern

```typescript
import { 
  ResultUtils, 
  isKafkaError, 
  isConnectionError,
  isSchemaValidationError 
} from '@egenomeai-libs/kafka';

const sendResult = await ResultUtils.wrapAsync(async () => {
  return producer.send({
    topic: 'events',
    messages: [{ subject: 'event-value', value: { data: 'test' } }],
  });
});

if (sendResult.ok) {
  console.log('Send successful:', sendResult.value);
} else {
  const error = sendResult.error;
  
  if (isConnectionError(error)) {
    console.error('Connection failed:', error.message);
    // Retry logic
  } else if (isSchemaValidationError(error)) {
    console.error('Schema validation failed:', error.message);
    // Don't retry, fix the schema
  } else if (isKafkaError(error)) {
    console.error('Kafka error:', error.message, 'Retryable:', error.retryable);
  }
}
```

### Health Monitoring and Statistics

```typescript
import { kafkaHealthCheck, getKafkaStats } from '@egenomeai-libs/kafka';

// Health monitoring
const health = await kafkaHealthCheck(producer);
console.log('Kafka Health:', {
  kafka: health.kafka,
  schemaRegistry: health.schemaRegistry,
  overall: health.overall
});

// Performance statistics
const stats = await getKafkaStats(producer);
console.log('Kafka Stats:', {
  producer: stats.producer,
  health: stats.health
});

// Producer-specific stats
const producerStats = producer.getStats();
console.log('Producer Stats:', {
  totalMessagesSent: producerStats.totalMessagesSent,
  averageSendLatency: producerStats.averageSendLatency,
  sendErrors: producerStats.sendErrors,
  schemaValidationErrors: producerStats.schemaValidationErrors
});
```

## 📋 Configuration

### Producer Configuration

```typescript
interface IKafkaProducerConfig {
  brokers: string[];                    // Kafka broker addresses
  clientId: string;                     // Unique client identifier
  schemaRegistryUrl: string;            // Schema Registry URL
  compression: 'snappy';                // Always Snappy compression
  schemaRegistryAuth?: {                // Optional authentication
    username: string;
    password: string;
  } | {
    apiKey: string;
    apiSecret: string;
  };
  requestTimeout?: number;              // Request timeout in ms (default: 30000)
  maxWaitTime?: number;                 // Max wait time in ms (default: 100)
  retry?: {                            // Retry configuration
    maxRetryTime: number;
    initialRetryTime: number;
    factor: number;
    multiplier: number;
    retries: number;
  };
}
```

### Environment Variables

```bash
# Required
KAFKA_BROKERS=localhost:9092,localhost:9093
SCHEMA_REGISTRY_URL=http://localhost:8081

# Optional
KAFKA_CLIENT_ID=my-service
SCHEMA_REGISTRY_USERNAME=admin
SCHEMA_REGISTRY_PASSWORD=secret
SCHEMA_REGISTRY_API_KEY=key
SCHEMA_REGISTRY_API_SECRET=secret
KAFKA_REQUEST_TIMEOUT=30000
KAFKA_MAX_WAIT_TIME=100
KAFKA_RETRIES=5
```

## 🔍 API Reference

### Main Functions

```typescript
// Producer creation
createKafkaProducer(config: IKafkaProducerConfig): Promise<IKafkaProducer>
createKafkaProducerFromEnvironment(): Promise<IKafkaProducer>
getOrCreateKafkaProducer(key: string, config: IKafkaProducerConfig): Promise<IKafkaProducer>

// Setup utilities
setupDevelopmentKafka(config: Partial<IKafkaProducerConfig>): Promise<IKafkaProducer>
setupProductionKafka(config: IKafkaProducerConfig): Promise<IKafkaProducer>

// Health and monitoring
kafkaHealthCheck(producer: IKafkaProducer): Promise<{ kafka: boolean; schemaRegistry: boolean; overall: boolean }>
getKafkaStats(producer: IKafkaProducer): Promise<{ producer: ProducerStats; health: ProducerHealth }>

// Logger utilities
createDevelopmentLogger(): KafkaLogger
createProductionLogger(): KafkaLogger
```

### Core Classes

```typescript
// Producer interface
interface IKafkaProducer {
  send(options: ProducerSendOptions): Promise<ProducerSendResult>
  sendMessage(topic: string, message: SchemaValidatedMessage): Promise<RecordMetadata>
  connect(): Promise<void>
  disconnect(): Promise<void>
  getHealth(): Promise<ProducerHealth>
  getStats(): ProducerStats
  flush(): Promise<void>
}

// Factory interface
interface IKafkaProducerFactory {
  createProducer(config: IKafkaProducerConfig): Promise<IKafkaProducer>
  createProducerFromEnvironment(): Promise<IKafkaProducer>
  getOrCreateProducer(key: string, config: IKafkaProducerConfig): Promise<IKafkaProducer>
  getCacheStats(): { size: number; maxSize: number; entries: string[] }
  clearCache(): Promise<void>
  shutdown(): Promise<void>
}
```

## 🧪 Testing

```typescript
import { 
  KafkaLoggerFactory,
  CompressionType,
  DEFAULT_KAFKA_CONFIG 
} from '@egenomeai-libs/kafka';

describe('Kafka Integration', () => {
  it('should send message with schema validation', async () => {
    const logger = KafkaLoggerFactory.createNoOpLogger();
    
    const config = {
      brokers: ['localhost:9092'],
      clientId: 'test-client',
      schemaRegistryUrl: 'http://localhost:8081',
      compression: CompressionType.SNAPPY,
    };
    
    // Your test implementation
  });
});
```

## 🔒 Production Best Practices

### Security
- Use environment variables for sensitive configuration
- Enable authentication for Schema Registry in production
- Use SSL/TLS for Kafka connections
- Implement proper access controls

### Performance
- Configure appropriate retry settings
- Monitor producer metrics and health
- Use batch message sending when possible
- Optimize schema design for efficiency

### Reliability
- Set up health checks and monitoring
- Implement proper error handling with retry logic
- Use delivery acknowledgment callbacks
- Monitor Schema Registry availability

## 📚 Examples

### Basic Message Sending

```typescript
const producer = await createKafkaProducer({
  brokers: ['localhost:9092'],
  clientId: 'example-service',
  schemaRegistryUrl: 'http://localhost:8081',
});

await producer.send({
  topic: 'events',
  messages: [{
    subject: 'event-value',
    value: { id: '123', type: 'click', timestamp: Date.now() },
    key: 'user-123'
  }]
});
```

### Batch Message Sending

```typescript
const messages = [
  { subject: 'user-event', value: { userId: '1', action: 'login' }, key: 'user-1' },
  { subject: 'user-event', value: { userId: '2', action: 'logout' }, key: 'user-2' },
  { subject: 'user-event', value: { userId: '3', action: 'signup' }, key: 'user-3' },
];

await producer.send({
  topic: 'user-events',
  messages,
  onDelivery: (metadata) => {
    console.log(`Batch delivered: ${metadata.length} messages`);
  }
});
```

### Error Handling

```typescript
try {
  await producer.send({
    topic: 'events',
    messages: [{ subject: 'invalid-subject', value: { data: 'test' } }]
  });
} catch (error) {
  if (isSchemaValidationError(error)) {
    console.error('Schema validation failed:', error.subject, error.message);
  } else if (isConnectionError(error)) {
    console.error('Connection failed, retrying...', error.message);
    // Implement retry logic
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](../../CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../../LICENSE) file for details.

## 🔗 Related Packages

- [@egenomeai-libs/logger](../logger/README.md) - Enterprise logging
- [@egenomeai-libs/cache](../cache/README.md) - Multi-tier caching
- [@egenomeai-libs/database](../database/README.md) - Database management
- [egenomeai-libs](../../README.md) - Complete package collection