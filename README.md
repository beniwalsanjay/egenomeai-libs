# eGenome AI Enterprise Libraries

[![npm version](https://badge.fury.io/js/egenomeai-libs.svg)](https://badge.fury.io/js/egenomeai-libs)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A comprehensive collection of enterprise-level TypeScript libraries for eGenome applications, providing robust solutions for logging, caching, database management, Kafka message streaming, and AWS services integration.

## 🚀 Features

### 📝 Logger (`@egenomeai-libs/logger`)

- **Simplified enterprise logging** with structured output and type safety
- **Configurable log levels** (error, warn, info, http, verbose, debug, silly) with automatic validation
- **Two transport types** (Console and configurable Winston) - plugin system removed for simplicity
- **Request correlation tracking** and distributed tracing support
- **High-performance design** with optimized async operations and minimal overhead
- **Simplified error handling system** with flexible context and automatic HTTP status mapping
- **Internal error tracking** and debugging capabilities for production troubleshooting
- **Clean dependency injection** with consistent InversifyJS patterns matching
- **Non-blocking async operations** with optimized string formatting and EPIPE error handling
- **Memory leak prevention** with automatic cleanup and bounded error history

### 🚀 Cache (`@egenomeai-libs/cache`)

- **Clean Result Pattern** for functional error handling with explicit typing
- **Multi-tier caching** (Memory, Redis, Multi-Tier) with L1/L2 strategies
- **Enterprise Dependency Injection** with categorized type organization (CACHE_TYPES, STORE_TYPES, FACTORY_TYPES)
- **Modular type system** with segregated interfaces, types, enums, and constants
- **Production-grade stores** with automatic Redis fallback to memory
- **Tag-based invalidation** and namespace isolation for multi-tenant applications
- **Advanced cache operations** with retry logic, conditional refresh, and parallel caching
- **Configuration management** with global settings and environment support
- **Comprehensive statistics** and performance monitoring
- **Factory patterns** for creating environment-specific store configurations
- **SOLID principles** implementation with clean, scalable architecture
- **Type safety** with zero `any` types and explicit typing throughout

### 🗄️ Database (`@egenomeai-libs/database`)

- **Knex.js integration** with enterprise features
- **Connection pooling** and health monitoring
- **Migration and schema management**
- **Transaction support** with various isolation levels
- **Multiple database support** (PostgreSQL, MySQL, SQLite)
- **Performance monitoring** and query statistics

### 📨 Kafka (`@egenomeai-libs/kafka`)

- **Enterprise-grade Kafka producer** with KafkaJS integration
- **Mandatory schema validation** using Confluent Schema Registry
- **Always-on Snappy compression** for optimal performance
- **Delivery acknowledgment callbacks** for reliable message delivery
- **SOLID principles architecture** with clean dependency injection
- **InversifyJS support** with categorized type organization
- **Result pattern** for functional error handling
- **Comprehensive error system** with typed error hierarchy and retry logic
- **Health monitoring** and performance statistics
- **Factory patterns** for producer creation and management
- **Environment-based configuration** support
- **Clean modular structure** following enterprise best practices

### ☁️ AWS (`@egenomeai-libs/aws`)

- **Scalable AWS SDK wrapper** with extensible architecture for multiple services
- **S3 presigned URL generation** for secure file uploads and downloads
- **Complete S3 operations** (upload, download, delete, list, copy, metadata)
- **Enterprise dependency injection** with InversifyJS and categorized types
- **Factory patterns** for service creation and configuration management
- **Structured error handling** with custom AwsError class and retry logic
- **Configuration helpers** with environment variable support
- **Health monitoring** and service validation
- **Direct instantiation support** alongside dependency injection
- **Type-safe configuration** with validation helpers
- **SOLID principles** implementation with clean, maintainable architecture
- **Comprehensive testing** with unit tests and examples

## 📦 Installation

### Install All Libraries

```bash
npm install egenomeai-libs
```

### Install Individual Libraries

```bash
# Logger only
npm install @egenomeai-libs/logger

# Cache only
npm install @egenomeai-libs/cache

# Database only
npm install @egenomeai-libs/database

# Kafka only
npm install @egenomeai-libs/kafka

# AWS only
npm install @egenomeai-libs/aws
```

### Optional Dependencies

```bash
# For Redis cache support
npm install ioredis

# For Winston logging integration 
npm install winston

# For database support
npm install knex pg mysql2 sqlite3 better-sqlite3

# For Kafka support
npm install kafkajs @kafkajs/confluent-schema-registry snappyjs

# For AWS support
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

## 🏁 Quick Start

### All-in-One Setup

```typescript
import { EGenome } from 'egenomeai-libs';

// Initialize for development
const egenome = await EGenome.initialize({
  service: 'my-service',
  environment: 'development',
  logger: {
    level: 'debug',
    enableConsole: true,
  },
  cache: {
    type: 'memory',
  },
  database: {
    type: 'postgresql',
    host: 'localhost',
    database: 'mydb',
    user: 'user',
    password: 'password',
  },
  kafka: {
    brokers: ['localhost:9092'],
    clientId: 'my-service',
    schemaRegistryUrl: 'http://localhost:8081',
  },
  aws: {
    region: 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    services: {
      s3: {
        defaultBucket: 'my-app-bucket',
      },
    },
  },
});

// Use the services
egenome.logger.info('Application started');
await egenome.cache.set('key', 'value');
const users = await egenome.database.raw('SELECT * FROM users');
await egenome.kafka.send({
  topic: 'user-events',
  messages: [{ subject: 'user-event', value: { userId: '123', action: 'login' } }],
});

// Use AWS services
const s3Service = egenome.aws.getService('s3');
const uploadUrl = await s3Service.generateUploadUrl({
  key: 'uploads/file.pdf',
  bucket: 'my-app-bucket',
  expiresIn: 3600,
});

// Health check
const health = await egenome.healthCheck();
console.log('System health:', health);
```

### Individual Library Usage

#### Logger

```typescript
import { createLogger, LogLevel, TransportType } from '@egenomeai-libs/logger';

const logger = createLogger({
  level: LogLevel.INFO,
  service: 'my-service',
  environment: 'production',
  enableCorrelation: true,
  transports: [
    {
      type: TransportType.CONSOLE,
      level: LogLevel.INFO,
      format: 'simple',
      colorize: true,
    },
    {
      type: TransportType.WINSTON,
      level: LogLevel.ERROR,
      winstonConfig: {
        filename: 'logs/app.log',
        format: 'json',
        maxSize: '10MB',
        maxFiles: 5,
      },
    },
  ],
});

// Enhanced logging with automatic correlation
logger.setCorrelationId('req_123456');
logger.info('User action', { userId: '123', action: 'login' });
logger.error('Authentication failed', { reason: 'invalid_credentials' }, new Error('Auth Error'));

// Get internal logger debug information
const internalErrors = logger.getInternalErrors();
if (internalErrors.length > 0) {
  console.warn('Logger internal errors:', internalErrors);
}
```

#### Cache

```typescript
import {
  createProductionStore,
  cacheItem,
  cacheWithTags,
  cacheWithConditionalRefresh,
  setupHybridCache,
  getGlobalConfig,
} from '@egenomeai-libs/cache';

// Configure global settings
const config = getGlobalConfig();
config.updateConfig({
  defaultTtlMs: 300000, // 5 minutes
  stores: {
    redis: { host: 'localhost', port: 6379 },
  },
});

// Create production-ready multi-tier store
const store = await createProductionStore('user-cache');

// High-level cache operations with retry logic
const userResult = await cacheItem({
  store,
  key: 'user:123',
  fetcher: () => fetchUserFromDB(123),
  options: {
    ttlMs: 300000,
    tags: ['users'],
    maxRetries: 3,
  },
});

if (userResult.ok) {
  console.log('User:', userResult.value.value);
  console.log('From cache:', userResult.value.fromCache);
}

// Advanced tag-based caching
const productResult = await cacheWithTags({
  store,
  key: 'product:456',
  fetcher: () => fetchProduct(456),
  tags: ['products', 'inventory', 'catalog'],
  options: { ttlMs: 600000 },
});

// Conditional refresh based on data freshness
const liveDataResult = await cacheWithConditionalRefresh({
  store,
  key: 'live-prices',
  fetcher: () => fetchLivePrices(),
  shouldRefresh: (cached, metadata) => {
    return Date.now() - metadata.createdAt > 60000; // Refresh if older than 1 min
  },
  options: { ttlMs: 300000 },
});

// Quick setup for different environments
const hybridCache = await setupHybridCache(); // L1 + L2 setup
const devCache = await setupDevelopmentCache(); // Quick dev setup

// Tag-based invalidation
await store.invalidateByTags(['users', 'products']);
```

#### Enterprise Cache with Dependency Injection

```typescript
import 'reflect-metadata';
import { 
  container,
  getStoreFactory,
  getCacheService,
  CACHE_TYPES,
  FACTORY_TYPES,
  StoreType,
  type ICacheService,
  type IStoreFactory
} from '@egenomeai-libs/cache';
import { injectable, inject } from 'inversify';

// Service with clean DI patterns using categorized types
@injectable()
class UserService {
  constructor(
    @inject(CACHE_TYPES.ICacheService) private cacheService: ICacheService,
    @inject(FACTORY_TYPES.IStoreFactory) private storeFactory: IStoreFactory
  ) {}
  
  async getUser(userId: string): Promise<User> {
    // Create or get user-specific store
    const userStore = await this.storeFactory.createStore({
      type: StoreType.ENHANCED_MEMORY,
      namespace: 'users',
      memoryConfig: { maxItems: 1000, defaultTtl: 300000 }
    });

    const result = await this.cacheService.cacheItem({
      store: userStore,
      key: `user:${userId}`,
      fetcher: () => this.fetchUserFromDB(userId),
      options: {
        ttlMs: 300000,
        tags: ['users'],
        maxRetries: 2
      }
    });
    
    return result.ok ? result.value.value : null;
  }
}

// Clean container usage
const userService = container.get<UserService>(UserService);
```

#### Database

```typescript
import { setupPostgreSQL } from '@egenomeai-libs/database';

const db = await setupPostgreSQL({
  host: 'localhost',
  database: 'myapp',
  user: 'postgres',
  password: 'password',
});

// Run migrations
await db.migrate();

// Execute queries
const users = await db.raw('SELECT * FROM users WHERE active = ?', [true]);

// Use transactions
await db.transaction(async trx => {
  await trx('users').insert({ name: 'John' });
  await trx('profiles').insert({ userId: 1, bio: 'Developer' });
});
```

#### Kafka

```typescript
import { 
  createKafkaProducer, 
  setupDevelopmentKafka,
  setupProductionKafka,
  kafkaHealthCheck,
  getKafkaStats,
  CompressionType,
  KAFKA_TYPES 
} from '@egenomeai-libs/kafka';

// Basic Kafka producer setup
const producer = await createKafkaProducer({
  brokers: ['localhost:9092'],
  clientId: 'my-service',
  schemaRegistryUrl: 'http://localhost:8081',
  compression: CompressionType.SNAPPY, // Always-on compression
});

// Send messages with schema validation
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
    },
  ],
  onDelivery: (metadata) => {
    console.log('Message delivered:', metadata);
  },
});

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

// Health monitoring
const health = await kafkaHealthCheck(producer);
console.log('Kafka health:', health);

// Performance statistics
const stats = await getKafkaStats(producer);
console.log('Kafka stats:', stats);
```

#### Enterprise Kafka with Dependency Injection

```typescript
import 'reflect-metadata';
import { 
  container,
  getKafkaProducerFactory,
  KAFKA_TYPES,
  type IKafkaProducer,
  type IKafkaProducerFactory
} from '@egenomeai-libs/kafka';
import { injectable, inject } from 'inversify';

// Service with clean DI patterns using categorized types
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

// Clean container usage
const eventService = container.get<EventService>(EventService);
```

## 🛠️ Express Integration

```typescript
import express from 'express';
import { 
  createErrorHandler,
  createLogger,
  LogLevel,
  TransportType 
} from '@egenomeai-libs/logger';
import { createProductionStore, cacheItem } from '@egenomeai-libs/cache';

const app = express();
const logger = createLogger({ 
  service: 'api-server',
  level: LogLevel.INFO,
  enableCorrelation: true,
  transports: [
    {
      type: TransportType.CONSOLE,
      level: LogLevel.INFO,
      colorize: true,
    },
    {
      type: TransportType.WINSTON,
      level: LogLevel.ERROR,
      options: {
        // Winston configuration for production logging
        filename: 'logs/app.log',
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        format: 'json',
      },
    },
  ],
});
const store = await createProductionStore('api-cache');

// Simplified error handling
const errorHandler = createErrorHandler(logger);

// Manual request logging middleware
app.use((req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || `req_${Date.now()}`;
  logger.setCorrelationId(correlationId);
  logger.info('Request started', { 
    method: req.method, 
    url: req.url,
    correlationId,
    userAgent: req.headers['user-agent']
  });
  
  // Log response completion
  res.on('finish', () => {
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      correlationId,
      responseTime: Date.now() - req.requestTime
    });
  });
  
  req.requestTime = Date.now();
  next();
});

// Your routes here
app.get('/api/users', async (req, res) => {
  const result = await cacheItem({
    store,
    key: 'users:all',
    fetcher: async () => {
      const users = await getUsersFromDatabase();
      return users;
    },
    options: {
      ttlMs: 300000, // 5 minutes
      tags: ['users', 'api'],
      maxRetries: 2,
    },
  });

  if (result.ok) {
    logger.info('Users retrieved successfully', { 
      count: result.value.value.length,
      fromCache: result.value.fromCache 
    });
    return res.json(result.value.value);
  }

  logger.error('Cache operation failed', { error: result.error.message });
  res.status(500).json({ error: 'Internal server error' });
});

// Enhanced error handling middleware (must be last)
app.use(errorHandler.createExpressMiddleware());

// Health check endpoint with logger diagnostics
app.get('/health/logger', (req, res) => {
  const internalErrors = logger.getInternalErrors();
  
  res.json({
    healthy: internalErrors.length === 0,
    diagnostics: {
      internalErrorCount: internalErrors.length,
      lastError: internalErrors[internalErrors.length - 1] || null,
    },
    status: internalErrors.length === 0 ? 'operational' : 'warning',
  });
});
```

## 🔧 Configuration

### Environment-Based Configuration

```typescript
import { setupFromEnvironment } from '@egenomeai-libs/database';

// Uses environment variables:
// DB_TYPE=postgresql
// DB_HOST=localhost
// DB_NAME=myapp
// DB_USER=postgres
// DB_PASSWORD=secret
// DB_SSL=false

const database = await setupFromEnvironment();
```

### Advanced Configuration

```typescript
import { EGenome } from 'egenomeai-libs';

const egenome = await EGenome.initialize({
  service: 'production-api',
  environment: 'production',
  logger: {
    level: 'info',
    enableFile: true,
    filePath: '/var/log/app.log',
  },
  cache: {
    type: 'multi-tier', // L1 Memory + L2 Redis
    redis: {
      host: 'redis-cluster.example.com',
      port: 6379,
      password: 'redis-secret',
    },
    multiTier: {
      l1TtlMs: 2 * 60 * 1000, // 2 minutes in L1
      l2TtlMs: 30 * 60 * 1000, // 30 minutes in L2
      writeThrough: true,
    },
  },
  database: {
    type: 'postgresql',
    host: 'pg-primary.example.com',
    port: 5432,
    database: 'production_db',
    user: 'app_user',
    password: 'db-secret',
  },
});
```

## 📊 Monitoring and Health Checks

```typescript
// Health monitoring
import { DatabaseHealthMonitor } from '@egenomeai-libs/database';

const healthMonitor = new DatabaseHealthMonitor(database);
healthMonitor.start(health => {
  if (!health.isHealthy) {
    logger.error('Database health check failed', { health });
  }
});

// Cache health and statistics
app.get('/cache/stats', async (req, res) => {
  const pingResult = await store.ping();
  const statsResult = await store.getStats();

  if (pingResult.ok && statsResult.ok) {
    res.json({
      healthy: pingResult.value,
      stats: statsResult.value,
      timestamp: new Date().toISOString(),
    });
  } else {
    res.status(503).json({ error: 'Cache health check failed' });
  }
});

// Overall system health
app.get('/health', async (req, res) => {
  const health = await egenome.healthCheck();
  const stats = await egenome.getStats();

  res.status(health.overall ? 200 : 503).json({
    health,
    stats,
    timestamp: new Date().toISOString(),
  });
});
```

## 🧪 Testing

```typescript
import { createMemoryStore } from '@egenomeai-libs/cache';
import { setupSQLite } from '@egenomeai-libs/database';

// Test setup
beforeAll(async () => {
  // Use in-memory cache for tests
  global.testCache = await createMemoryStore({
    maxItems: 1000,
    enableStats: true,
  });

  // Use SQLite in-memory database for tests
  global.testDb = await setupSQLite({ filename: ':memory:' });
  await global.testDb.migrate();
});

afterAll(async () => {
  await global.testCache.close();
  await global.testDb.close();
});
```

## 🔒 Production Best Practices

### Security

- Use environment variables for sensitive configuration
- Enable SSL/TLS for database and Redis connections
- Implement proper authentication and authorization
- Use correlation IDs for request tracking

### Performance

- Configure appropriate connection pool sizes
- Use Redis for distributed caching
- Implement proper cache invalidation strategies
- Monitor query performance and slow queries

### Reliability

- Set up health checks and monitoring
- Implement circuit breakers for external dependencies
- Use transactions for data consistency
- Configure proper backup and disaster recovery

#### AWS

```typescript
import { 
  S3Service, 
  AwsWrapper,
  AwsConfigHelper,
  AWS_TYPES,
  SERVICE_TYPES,
  createAwsContainer 
} from '@egenomeai-libs/aws';

// Direct instantiation approach
const s3Service = new S3Service();
await s3Service.initialize({
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  defaultBucket: 'my-app-bucket',
});

// Generate presigned URLs for secure file operations
const uploadUrl = await s3Service.generateUploadUrl({
  key: 'uploads/document.pdf',
  bucket: 'my-app-bucket',
  expiresIn: 3600, // 1 hour
  contentType: 'application/pdf',
});

const downloadUrl = await s3Service.generateDownloadUrl({
  key: 'files/image.jpg',
  bucket: 'my-app-bucket',
  expiresIn: 1800, // 30 minutes
});

// Direct S3 operations
const uploadResult = await s3Service.uploadObject({
  bucket: 'my-app-bucket',
  key: 'data/file.json',
  body: JSON.stringify({ data: 'example' }),
  contentType: 'application/json',
});

const fileExists = await s3Service.objectExists({
  bucket: 'my-app-bucket',
  key: 'data/file.json',
});

const objects = await s3Service.listObjects({
  bucket: 'my-app-bucket',
  prefix: 'uploads/',
  maxKeys: 100,
});

// Using AwsWrapper for multiple services
const awsWrapper = new AwsWrapper();
await awsWrapper.initialize({
  defaultRegion: 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  servicesToInitialize: ['s3'],
  services: {
    s3: {
      region: 'us-east-1',
      defaultBucket: 'my-app-bucket',
    },
  },
});

const s3FromWrapper = awsWrapper.getService('s3');
const healthCheck = await awsWrapper.healthCheck();

// Dependency injection approach
const container = createAwsContainer();
const s3ServiceDI = container.get<S3Service>(SERVICE_TYPES.S3Service);

// Configuration helpers
const config = AwsConfigHelper.getConfigFromEnv();
const s3Config = AwsConfigHelper.createS3Config({
  region: 'us-west-2',
  defaultBucket: 'backup-bucket',
});

// Health monitoring
const health = await s3Service.healthCheck();
console.log('S3 Health:', health);
```

## 📚 API Documentation

### Logger API

- [Logger Documentation](./packages/logger/README.md)

### Cache API

- [Cache Documentation](./packages/cache/README.md)

### Database API

- [Database Documentation](./packages/database/README.md)

### Kafka API

- [Kafka Documentation](./packages/kafka/README.md)

### AWS API

- [AWS Documentation](./packages/aws/README.md)

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md)
for details.

### Development Setup

```bash
# Clone the repository
git clone https://github.com/egenome/egenomeai-libs.git
cd egenomeai-libs

# Install dependencies
npm install

# Build all packages
npm run build:all

# Run tests
npm run test:all

# Start development mode
npm run dev
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file
for details.

## 🙋‍♂️ Support

- 📧 Email: support@egenome.ai
- 📖 Documentation: [docs.egenome.ai](https://docs.egenome.ai)
- 🐛 Issues: [GitHub Issues](https://github.com/egenome/egenomeai-libs/issues)

## 🗺️ Roadmap

- [ ] GraphQL integration for database queries
- [ ] Distributed tracing support
- [ ] Metrics export (Prometheus/StatsD)
- [ ] MongoDB support
- [ ] Advanced caching strategies (bloom filters, consistent hashing)
- [ ] Stream processing utilities
- [ ] Message queue integration

---

Made with ❤️ by the eGenome AI Team
