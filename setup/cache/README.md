# eGenomeAI Cache Library - Examples

This directory contains comprehensive examples demonstrating the eGenomeAI cache library capabilities, following enterprise-grade patterns and best practices.

## 🚀 Quick Start

```bash
# Start Redis (required for full functionality)
npm run start-redis

# Run the comprehensive demo (recommended first run)
npm run demo

# Or run individual examples
npm run basic-patterns
npm run redis-store
npm run multi-tier
npm run advanced-patterns
npm run statistics
```

## 📋 Prerequisites

### Required
- Node.js 18+
- eGenomeAI cache library

### Optional (for full functionality)
- Docker & Docker Compose
- Redis (started via `docker-compose up -d`)

## 📚 Examples Overview

### 1. Basic Patterns (`01-basic-patterns.js`)
**Command:** `npm run basic-patterns`

Demonstrates fundamental cache operations:
- Memory store creation and configuration
- Basic set/get operations with TTL
- Batch operations (mset/mget)
- Cache item service with fetcher functions
- Error handling and default values

**Key Features:**
- ✅ Memory-only operations (no external dependencies)
- ⚡ Sub-millisecond cache access
- 🔄 Automatic TTL expiration
- 📦 Batch operations for efficiency

### 2. Redis Store (`02-redis-store.js`)
**Command:** `npm run redis-store`

Shows Redis-specific caching capabilities:
- Redis store configuration and connection
- Persistent data storage
- Large data handling and performance
- Different configuration methods (URL, detailed config)
- Production patterns and health monitoring

**Key Features:**
- 💾 Persistent cache across restarts
- 🔧 Flexible configuration options
- 📈 Large data handling
- 🏥 Health checks and monitoring

**Prerequisites:** Redis must be running (`npm run start-redis`)

### 3. Multi-Tier Cache (`03-multi-tier-cache.js`)
**Command:** `npm run multi-tier`

Demonstrates L1 (Memory) + L2 (Redis) architecture:
- Multi-tier store creation with local Redis as L2
- Cache promotion from L2 to L1
- Write-through and write-behind strategies
- Performance comparison across tiers
- Lifecycle management and eviction

**Key Features:**
- 🏗️ Two-tier architecture (Memory + Redis)
- 📈 Automatic cache promotion
- ⚡ L1 speed with L2 persistence
- 🔄 Configurable write strategies

**Prerequisites:** Redis must be running for L2 cache

### 4. Advanced Patterns (`04-advanced-patterns.js`)
**Command:** `npm run advanced-patterns`

Enterprise-grade caching patterns:
- Cache-aside pattern (lazy loading)
- Write-through pattern
- Cache invalidation strategies
- Bulk operations and batch processing
- Production optimization patterns
- Circuit breaker for cache failures

**Key Features:**
- 🎯 Production-ready patterns
- 📦 Bulk operation optimization
- 🏷️ Tag-based invalidation
- 🚧 Circuit breaker protection
- 🔄 Multiple invalidation strategies

### 5. Statistics & Monitoring (`05-statistics-monitoring.js`)
**Command:** `npm run statistics`

Operational monitoring and insights:
- Basic statistics collection
- Real-time performance tracking
- Redis-specific monitoring
- Operational dashboard simulation
- Performance alerts and recommendations

**Key Features:**
- 📊 Comprehensive metrics tracking
- 🚨 Performance alerts
- 🖥️ Operational dashboard
- 📈 Real-time monitoring
- 💡 Automated recommendations

### 6. Comprehensive Demo (`06-comprehensive-demo.js`)
**Command:** `npm run demo`

Complete end-to-end demonstration:
- Runs all examples in sequence
- Prerequisites checking
- Performance benchmarking
- Success rate tracking
- Integration guidance

**Command Options:**
- `npm run demo` - Full demonstration
- `npm run demo -- --quick` - Essential features only
- `npm run demo -- --interactive` - Choose specific steps

## 🔧 Configuration

### Redis Setup (Docker)
```bash
# Start Redis and RedisInsight
docker-compose up -d

# Check Redis is running
docker-compose ps

# View Redis data
open http://localhost:5540  # RedisInsight UI
```

### Package Scripts
```json
{
  "basic-patterns": "node examples/01-basic-patterns.js",
  "redis-store": "node examples/02-redis-store.js",
  "multi-tier": "node examples/03-multi-tier-cache.js",
  "advanced-patterns": "node examples/04-advanced-patterns.js",
  "statistics": "node examples/05-statistics-monitoring.js",
  "demo": "node examples/06-comprehensive-demo.js",
  "demo:full": "npm run basic-patterns && sleep 2 && npm run redis-store && sleep 1 && npm run multi-tier && sleep 1 && npm run advanced-patterns",
  "start-redis": "docker-compose up -d",
  "stop-redis": "docker-compose down"
}
```

## 🏗️ Architecture Patterns Demonstrated

### Memory Store
```javascript
import { createMemoryStore } from '@egenomeai-libs/cache';

const store = await createMemoryStore({
  maxItems: 100,
  defaultTtl: 60000,
  enableStats: true,
});
```

### Redis Store
```javascript
import { createRedisStore } from '@egenomeai-libs/cache';

const store = await createRedisStore({
  host: 'localhost',
  port: 6379,
  keyPrefix: 'app:',
});
```

### Multi-Tier Store
```javascript
import { StoreFactory, StoreType } from '@egenomeai-libs/cache';

const factory = new StoreFactory(logger, config);
const store = await factory.createStore({
  type: StoreType.MULTI_TIER,
  multiTierConfig: {
    l1TtlMs: 2 * 60 * 1000,      // 2 minutes in L1
    l2TtlMs: 30 * 60 * 1000,     // 30 minutes in L2
    populateL1OnL2Hit: true,     // Promote L2 hits to L1
    writeThrough: true,          // Write to both tiers
  },
});
```

### Production Store
```javascript
import { createProductionStore } from '@egenomeai-libs/cache';

// Automatically falls back from Redis to Memory if Redis unavailable
const store = await createProductionStore('my-app');
```

## 🎯 Usage Patterns

### Cache-Aside Pattern
```javascript
const getUserWithCache = async (userId) => {
  const cacheKey = `user:${userId}`;
  
  // Try cache first
  const cached = await cache.get(cacheKey);
  if (cached.ok && cached.value) {
    return { user: cached.value, source: 'cache' };
  }
  
  // Cache miss - fetch from database
  const user = await database.findUser(userId);
  
  // Store in cache for future requests
  await cache.set(cacheKey, user, { ttlMs: 300000 });
  
  return { user, source: 'database' };
};
```

### Cache Item Service
```javascript
import { cacheItem } from '@egenomeai-libs/cache';

const result = await cacheItem({
  store,
  key: 'expensive:computation',
  fetcher: async () => {
    // Expensive operation
    return await performComplexCalculation();
  },
  options: {
    ttlMs: 600000,        // 10 minutes
    maxRetries: 3,        // Retry on failure
    retryDelayMs: 1000,   // 1 second retry delay
    tags: ['computation', 'expensive'],
  },
});
```

### Bulk Operations
```javascript
// Bulk set
const operations = [
  { key: 'user:1', value: { name: 'User 1' } },
  { key: 'user:2', value: { name: 'User 2' } },
  { key: 'user:3', value: { name: 'User 3' } },
];
await store.mset(operations);

// Bulk get
const keys = ['user:1', 'user:2', 'user:3'];
const results = await store.mget(keys);
```

## 📊 Performance Characteristics

### Memory Store
- **Access Time:** < 1ms
- **Throughput:** ~50,000 ops/sec
- **Use Case:** Fast access, temporary data
- **Limitations:** Non-persistent, memory-bound

### Redis Store
- **Access Time:** 1-5ms (local), 10-50ms (network)
- **Throughput:** ~10,000 ops/sec (local)
- **Use Case:** Persistent cache, shared across instances
- **Benefits:** Durability, advanced data structures

### Multi-Tier
- **L1 Hit:** < 1ms (memory speed)
- **L2 Hit:** 1-5ms (Redis speed)
- **Use Case:** Best of both worlds
- **Benefits:** Speed + persistence + automatic promotion

## 🚨 Error Handling

All examples demonstrate comprehensive error handling:

```javascript
try {
  const result = await store.get('key');
  if (result.ok) {
    console.log('Success:', result.value);
  } else {
    console.error('Cache error:', result.error);
  }
} catch (error) {
  console.error('Operation failed:', error.message);
  // Implement fallback strategy
}
```

## 🔍 Monitoring & Debugging

### Enable Statistics
```javascript
const store = await createMemoryStore({
  enableStats: true,
  debug: true,
});

const stats = await store.getStats();
console.log('Hit ratio:', stats.value.hitRatio);
console.log('Memory usage:', stats.value.memoryUsageBytes);
```

### Health Checks
```javascript
const health = await store.ping();
if (health.ok) {
  console.log('Cache is healthy');
} else {
  console.error('Cache health check failed');
}
```

## 🐛 Troubleshooting

### Redis Connection Issues
```bash
# Check if Redis is running
docker-compose ps

# View Redis logs
docker-compose logs redis

# Restart Redis
docker-compose restart redis
```

### Memory Store Issues
- Check `maxItems` and `maxMemoryBytes` configuration
- Monitor memory usage with `getStats()`
- Implement cleanup strategies for long-running applications

### Performance Issues
- Use bulk operations for multiple keys
- Implement appropriate TTL values
- Monitor hit ratios and adjust cache strategies
- Consider multi-tier architecture for mixed workloads

## 📖 Additional Resources

- [eGenomeAI Cache Documentation](../../packages/cache/README.md)
- [Cache Patterns Best Practices](../../docs/cache-patterns.md)
- [Production Deployment Guide](../../docs/production-deployment.md)
- [Performance Tuning Guide](../../docs/performance-tuning.md)

## 🤝 Contributing

When adding new examples:
1. Follow the established naming pattern (`0X-example-name.js`)
2. Include comprehensive error handling
3. Add performance measurements where relevant
4. Update this README with new patterns
5. Ensure examples work with and without Redis

## 📄 License

This example code is part of the eGenomeAI library and follows the same license terms.
