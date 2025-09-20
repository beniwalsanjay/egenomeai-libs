# @egenomeai-libs/cache

Enterprise-level caching solution with clean Result patterns, multi-tier
architecture, and advanced cache management features.

## 🚀 Features

- **Clean Architecture**: Modular design following SOLID principles with segregated types
- **Enterprise Dependency Injection**: Clean Inversify patterns with categorized type organization
- **Zero `any` Types**: 100% explicit typing with strict TypeScript configuration
- **Production-Grade Stores**: Automatic Redis fallback to enhanced memory for high availability
- **Clean Result Pattern**: Functional error handling with `Result<T, E>` and explicit error types
- **Multi-Tier Caching**: L1 (Memory) + L2 (Redis) with intelligent promotion strategies
- **Factory Patterns**: Environment-specific store creation with configuration management
- **Advanced Cache Operations**: Parallel caching, conditional refresh, and retry logic
- **Tag-based Invalidation**: Multi-tenant cache invalidation with namespace isolation
- **Comprehensive Statistics**: Performance monitoring and operational metrics
- **Simplified API**: Clean, consistent interfaces with reduced complexity

## 📦 Installation

```bash
npm install @egenomeai-libs/cache

# Optional dependencies
npm install ioredis  # For Redis support
```

## 🏁 Quick Start

### Basic Usage

```typescript
import { createMemoryStore } from '@egenomeai-libs/cache';

const store = await createMemoryStore({
  maxItems: 1000,
  defaultTtl: 5 * 60 * 1000, // 5 minutes
});

// Simple operations with Result pattern
const setResult = await store.set('user:123', { name: 'John' });
if (setResult.ok) {
  console.log('Value stored successfully');
}

const getResult = await store.get('user:123');
if (getResult.ok) {
  console.log('User:', getResult.value);
} else {
  console.error('Error:', getResult.error.message);
}
```

### Production Setup

```typescript
import {
  createProductionStore,
  cacheItem,
  getGlobalConfig,
} from '@egenomeai-libs/cache';

// Configure global settings
const config = getGlobalConfig();
config.updateConfig({
  defaultTtlMs: 10 * 60 * 1000, // 10 minutes
  stores: {
    redis: {
      host: 'redis.example.com',
      port: 6379,
      keyPrefix: 'myapp:',
    },
  },
});

// Create production-ready multi-tier store
const store = await createProductionStore('api-cache');

// High-level cache operations
const userResult = await cacheItem({
  store,
  key: 'user:456',
  fetcher: async () => {
    return await fetchUserFromDatabase(456);
  },
  options: {
    ttlMs: 15 * 60 * 1000, // 15 minutes
    tags: ['users', 'profiles'],
    maxRetries: 3,
    retryDelayMs: 1000,
  },
});

if (userResult.ok) {
  console.log('User:', userResult.value.value);
  console.log('From cache:', userResult.value.fromCache);
  console.log(
    'Operation time:',
    userResult.value.metadata.operationTimeMs,
    'ms'
  );
}
```

## 🏗️ Architecture

### Store Factory Pattern

```typescript
import { StoreFactory, StoreType } from '@egenomeai-libs/cache';

const factory = new StoreFactory();

// Enhanced memory store
const memoryStore = await factory.createStore({
  type: StoreType.ENHANCED_MEMORY,
  namespace: 'user-sessions',
  memoryConfig: {
    maxItems: 1000,
    maxMemoryBytes: 50 * 1024 * 1024, // 50MB
    evictionPolicy: 'LRU',
  },
});

// Multi-tier store
const multiTierStore = await factory.createStore({
  type: StoreType.MULTI_TIER,
  namespace: 'api-cache',
  multiTierConfig: {
    l1Type: StoreType.ENHANCED_MEMORY,
    l2Type: StoreType.REDIS,
    config: {
      l1TtlMs: 2 * 60 * 1000, // 2 minutes in L1
      l2TtlMs: 30 * 60 * 1000, // 30 minutes in L2
      populateL1OnL2Hit: true, // Promote L2 -> L1
      writeThrough: true, // Write to both immediately
    },
  },
});
```

### URL-based Configuration

```typescript
// Create from URLs
const redisStore = await factory.createStoreFromUrl(
  'redis://localhost:6379/0',
  'redis-cache'
);

const memoryStore = await factory.createStoreFromUrl(
  'memory://localhost?maxMemoryMB=100&ttlMs=300000',
  'memory-cache'
);
```

## 🎯 Advanced Use Cases

### Cache with Retry Logic

```typescript
import { 
  cacheItem, 
  cacheWithInvalidation, 
  cacheWithTags,
  cacheWithConditionalRefresh,
  cacheMultipleItems 
} from '@egenomeai-libs/cache';

// Robust caching with retries and fallbacks
const result = await cacheItem({
  store,
  key: 'critical-data',
  fetcher: async () => {
    // May throw errors
    return await fetchFromExternalAPI();
  },
  options: {
    ttlMs: 5 * 60 * 1000,
    maxRetries: 3,
    retryDelayMs: 1000,
    defaultValue: { fallback: true },
    tags: ['external-api'],
  },
});

// Cache with time-based invalidation
const sessionResult = await cacheWithInvalidation({
  store,
  key: 'session:abc123',
  fetcher: async () => fetchSessionData('abc123'),
  invalidateAfterMs: 60 * 60 * 1000, // 1 hour
  options: { tags: ['sessions'] },
});

// Cache with tag-based operations
const taggedResult = await cacheWithTags({
  store,
  key: 'product:123',
  fetcher: async () => fetchProduct(123),
  tags: ['products', 'inventory', 'catalog'],
  options: { ttlMs: 30 * 60 * 1000 },
});

// Cache with conditional refresh
const refreshResult = await cacheWithConditionalRefresh({
  store,
  key: 'live-data',
  fetcher: async () => fetchLiveData(),
  shouldRefresh: (cachedValue, metadata) => {
    // Refresh if data is older than 5 minutes
    return Date.now() - metadata.createdAt > 5 * 60 * 1000;
  },
  options: { ttlMs: 15 * 60 * 1000 },
});

// Cache multiple items efficiently
const multipleInputs = [
  { store, key: 'user:1', fetcher: () => fetchUser(1) },
  { store, key: 'user:2', fetcher: () => fetchUser(2) },
  { store, key: 'user:3', fetcher: () => fetchUser(3) },
];

const multipleResult = await cacheMultipleItems(multipleInputs);
if (multipleResult.ok) {
  for (const [key, result] of multipleResult.value.entries()) {
    console.log(`${key}:`, result.value);
  }
}
```

### Batch Operations

```typescript
// Batch set operations
const setOperations = [
  { key: 'user:1', value: { name: 'Alice' }, options: { tags: ['users'] } },
  { key: 'user:2', value: { name: 'Bob' }, options: { tags: ['users'] } },
  { key: 'user:3', value: { name: 'Charlie' }, options: { tags: ['users'] } },
];

const batchResult = await store.mset(setOperations);
if (batchResult.ok) {
  console.log('Successful sets:', batchResult.value.successful.length);
}

// Batch get operations
const getResult = await store.mget(['user:1', 'user:2', 'user:3']);
if (getResult.ok) {
  for (const [key, value] of getResult.value.entries()) {
    console.log(key, value);
  }
}
```

### Tag-based Invalidation

```typescript
// Store with tags
await store.set('product:1', product1, { tags: ['products', 'electronics'] });
await store.set('product:2', product2, { tags: ['products', 'books'] });
await store.set('user:1', user1, { tags: ['users'] });

// Get all products
const products = await store.getByTag('products');

// Invalidate all electronics
await store.invalidateByTags(['electronics']);

// Invalidate everything for a user
await store.invalidateByTags(['user:1']);
```

## 📊 Monitoring and Statistics

```typescript
// Health check
const pingResult = await store.ping();
console.log('Store healthy:', pingResult.ok && pingResult.value);

// Comprehensive statistics
const statsResult = await store.getStats();
if (statsResult.ok) {
  const stats = statsResult.value;
  console.log(`Hit ratio: ${(stats.hitRatio * 100).toFixed(2)}%`);
  console.log(`Efficiency: ${stats.efficiency.toFixed(2)}`);
  console.log(
    `Memory usage: ${(stats.memoryUsageBytes / 1024 / 1024).toFixed(2)} MB`
  );
  console.log(`Average response: ${stats.averageResponseTime.toFixed(2)} ms`);
}

// Reset statistics
await store.resetStats();
```

## 🔧 Configuration

### Global Configuration

```typescript
import { getGlobalConfig } from '@egenomeai-libs/cache';

const config = getGlobalConfig();
config.updateConfig({
  defaultTtlMs: 10 * 60 * 1000,
  debug: process.env.NODE_ENV === 'development',
  stores: {
    memory: {
      maxMemoryBytes: 100 * 1024 * 1024,
      cleanupIntervalMs: 30 * 1000,
      autoCleanup: true,
    },
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      keyPrefix: 'myapp:',
    },
  },
});
```

### Environment-based Setup

```typescript
// Environment variables:
// REDIS_HOST=redis.example.com
// REDIS_PORT=6379
// REDIS_PASSWORD=secret

const store = await createProductionStore('main-cache');
```

### Setup Convenience Functions

```typescript
import { 
  setupDevelopmentCache, 
  setupProductionCache, 
  setupHybridCache 
} from '@egenomeai-libs/cache';

// Quick development setup
const devCache = await setupDevelopmentCache();
// Creates enhanced memory store with 1000 items, 5min TTL, stats enabled

// Production setup
const prodCache = await setupProductionCache({
  host: 'redis.example.com',
  port: 6379,
  password: 'secret'
});
// Creates Redis store or falls back to enhanced memory store

// Hybrid multi-tier setup
const hybridCache = await setupHybridCache();
// Creates L1 (5min) + L2 (1hour) multi-tier store with promotion
```

## 🏗️ Enterprise Dependency Injection Support

### Clean Inversify Patterns

```typescript
import 'reflect-metadata';
import { 
  container,
  CACHE_TYPES,
  FACTORY_TYPES,
  StoreType,
  type ICacheService,
  type IStoreFactory,
  type IKeyValueStore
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
      memoryConfig: { 
        maxItems: 1000, 
        defaultTtl: 300000,
        enableStats: true 
      }
    });

    const result = await this.cacheService.cacheItem({
      store: userStore,
      key: `user:${userId}`,
      fetcher: () => this.fetchUserFromDB(userId),
      options: {
        ttlMs: 300000, // 5 minutes
        tags: ['users'],
        maxRetries: 3
      }
    });
    
    if (result.ok) {
      return result.value.value;
    }
    throw new Error(`Failed to get user: ${result.error.message}`);
  }
}

// API Controller with production store
@injectable()
class ApiController {
  private apiStore: IKeyValueStore<any>;

  constructor(
    @inject(CACHE_TYPES.ICacheService) private cacheService: ICacheService,
    @inject(FACTORY_TYPES.IStoreFactory) private storeFactory: IStoreFactory
  ) {}

  async init(): Promise<void> {
    // Create production-ready store
    this.apiStore = await this.storeFactory.createProductionStore('api-cache');
  }
  
  async handleRequest(endpoint: string): Promise<any> {
    const result = await this.cacheService.cacheItem({
      store: this.apiStore,
      key: `api:${endpoint}`,
      fetcher: () => this.processApiRequest(endpoint),
      options: { ttlMs: 60000, tags: ['api'] }
    });
    
    return result.ok ? result.value.value : null;
  }
}

// Use the container directly
const userService = container.get<UserService>(UserService);
```

### Container Factory Patterns

```typescript
import { 
  CacheContainerFactory,
  DIContainer 
} from '@egenomeai-libs/cache';

// Development environment
const devContainer = CacheContainerFactory.createDevelopmentContainer();

// Production environment  
const prodContainer = CacheContainerFactory.createProductionContainer();

// Custom enterprise setup
const enterpriseContainer = CacheContainerFactory.createCacheContainer();

// Register custom cache stores
DIContainer.registerCacheStore('enhanced-memory', 'users', {
  maxItems: 5000,
  defaultTtl: 300000,
  enableStats: true
});

DIContainer.registerCacheStore('redis', 'sessions', {
  host: process.env.REDIS_HOST,
  port: 6379,
  keyPrefix: 'session:'
});

// Get registered services
const userCacheService = DIContainer.getCacheService('user-service');
const sessionCache = DIContainer.getCacheStore('redis', 'sessions');
```

### Integration with Existing DI Systems

```typescript
import { Container } from 'inversify';
import { createCacheContainer, TYPES } from '@egenomeai-libs/cache';

// Integrate with existing application container
const appContainer = new Container();
const cacheContainer = createCacheContainer();

// Bind cache services to app container
appContainer.bind('CacheService:users')
  .toConstantValue(cacheContainer.get(TYPES.CacheItemService));

appContainer.bind('StoreFactory')
  .toConstantValue(cacheContainer.get(TYPES.StoreFactory));

// Use in application services
@injectable()
class ApplicationService {
  constructor(
    @inject('CacheService:users') private userCache: InjectableCacheService,
    @inject('StoreFactory') private storeFactory: InjectableStoreFactory
  ) {}
}
```

## 🧪 Testing

```typescript
import { createMemoryStore } from '@egenomeai-libs/cache';

describe('My App', () => {
  let testCache;

  beforeAll(async () => {
    testCache = await createMemoryStore({
      maxItems: 100,
      enableStats: true,
    });
  });

  afterAll(async () => {
    await testCache.close();
  });

  it('should cache user data', async () => {
    const setResult = await testCache.set('test:user', { id: 1, name: 'Test' });
    expect(setResult.ok).toBe(true);

    const getResult = await testCache.get('test:user');
    expect(getResult.ok).toBe(true);
    expect(getResult.value).toEqual({ id: 1, name: 'Test' });
  });
});
```

## 🔒 Best Practices

### Error Handling

```typescript
// Always check Result.ok before using value
const result = await store.get('key');
if (result.ok) {
  // Safe to use result.value
  console.log('Value:', result.value);
} else {
  // Handle the error
  console.error('Cache error:', result.error.message);
}

// Use type guards for specific error types
import { isCacheError, isStoreError } from '@egenomeai-libs/cache';

if (!result.ok) {
  if (isCacheError(result.error)) {
    console.log('Cache-specific error:', result.error.code);
  } else if (isStoreError(result.error)) {
    console.log('Store-specific error:', result.error.code);
  }
}
```

### Resource Management

```typescript
// Always close stores when done
try {
  const store = await createProductionStore('temp-cache');
  // Use store...
} finally {
  await store.close();
}

// Use proper TTLs to prevent memory leaks
await store.set('temp-data', data, {
  ttlMs: 5 * 60 * 1000, // 5 minutes
});
```

### Performance Optimization

```typescript
// Use namespaces for isolation
const userCache = await createMemoryStore({
  /* config */
});
const productCache = await createMemoryStore({
  /* config */
});

// Use appropriate store types for use case
const sessionStore = await createMemoryStore({
  // Fast, temporary
  maxItems: 10000,
  defaultTtl: 30 * 60 * 1000,
});

const apiCache = await createProductionStore('api'); // Persistent, distributed
```

## 📚 API Reference

### Core Interfaces

- `IKeyValueStore<V>` - Main store interface
- `IEvictableStore<V>` - Store with eviction capabilities
- `Result<T, E>` - Functional result type
- `StoreFactory` - Store creation factory

### Store Types

- `StoreType.ENHANCED_MEMORY` - Advanced memory store
- `StoreType.REDIS` - Redis-based store
- `StoreType.MULTI_TIER` - L1 + L2 hybrid store
- `StoreType.NAMESPACED` - Namespace wrapper

### Convenience Functions

- `createMemoryStore()` - Create memory store
- `createRedisStore()` - Create Redis store
- `createProductionStore()` - Create production-ready store
- `createStoreFromUrl()` - Create from URL config

### High-level Operations

- `cacheItem()` - Advanced cache with retry
- `cacheWithInvalidation()` - Time-based invalidation
- `cacheMultipleItems()` - Batch cache operations
- `cacheWithTags()` - Tag-based cache operations
- `cacheWithConditionalRefresh()` - Conditional refresh logic

### Enterprise Dependency Injection

- `container` - Pre-configured Inversify DI container
- `CACHE_TYPES` - Core cache service type constants  
- `STORE_TYPES` - Store implementation type constants
- `FACTORY_TYPES` - Factory service type constants
- `getCacheService()` - Get cache service from container
- `getStoreFactory()` - Get store factory from container

### Type Categories

- **CACHE_TYPES**: Core cache service types (`ICacheService`, `CacheService`, etc.)
- **STORE_TYPES**: Store implementation types (`IKeyValueStore`, `InMemoryStore`, etc.)
- **FACTORY_TYPES**: Factory service types (`IStoreFactory`, `StoreFactory`)
- **CONFIG_TYPES**: Configuration types

### Injectable Interfaces

- `InjectableCacheStore<V>` - Injectable cache store interface
- `InjectableCacheService` - Injectable cache service interface  
- `InjectableStoreFactory` - Injectable store factory interface

### Service Registry

- `CacheServiceRegistry` - Service name registration and management
- `CacheStoreRegistry` - Store type registration and management
- `CacheItemService` - Service-layer cache operations (now injectable)

### Setup Functions

- `setupDevelopmentCache()` - Quick dev environment setup
- `setupProductionCache()` - Production-ready cache setup  
- `setupHybridCache()` - Multi-tier cache setup


## 📄 License

MIT - see [LICENSE](../../LICENSE) file for details.
