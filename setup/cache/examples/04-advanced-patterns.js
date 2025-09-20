#!/usr/bin/env node

/**
 * @file Advanced Cache Patterns
 * This script demonstrates advanced caching patterns including cache-aside, write-through,
 * invalidation strategies, bulk operations, and production optimization techniques.
 */

import {
  createMemoryStore,
  createRedisStore,
  createProductionStore,
  cacheItem,
  cacheMultipleItems,
  cacheWithInvalidation,
  Ok,
  Err,
} from '@egenomeai-libs/cache';

/**
 * Sleep helper function
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Display section header
 */
function displayHeader(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🎯 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Simulate database operations
 */
class MockDatabase {
  constructor() {
    this.data = new Map();
    this.queryCount = 0;
    this.writeCount = 0;
  }

  async findUser(id) {
    this.queryCount++;
    await sleep(50); // Simulate DB latency
    
    if (!this.data.has(`user:${id}`)) {
      // Create mock user if not exists
      this.data.set(`user:${id}`, {
        id,
        name: `User ${id}`,
        email: `user${id}@example.com`,
        profile: {
          avatar: `https://example.com/avatar/${id}.jpg`,
          bio: `I am user number ${id}`,
          joinDate: new Date().toISOString(),
        },
        preferences: {
          theme: Math.random() > 0.5 ? 'dark' : 'light',
          language: 'en',
          notifications: true,
        },
      });
    }
    
    return this.data.get(`user:${id}`);
  }

  async updateUser(id, updates) {
    this.writeCount++;
    await sleep(30); // Simulate write latency
    
    const existing = await this.findUser(id);
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.data.set(`user:${id}`, updated);
    return updated;
  }

  async findMultipleUsers(ids) {
    const users = await Promise.all(ids.map(id => this.findUser(id)));
    return users.filter(Boolean);
  }

  getStats() {
    return {
      queryCount: this.queryCount,
      writeCount: this.writeCount,
      recordCount: this.data.size,
    };
  }

  reset() {
    this.queryCount = 0;
    this.writeCount = 0;
  }
}

/**
 * Cache-Aside Pattern (Lazy Loading)
 */
async function cacheAsidePattern() {
  displayHeader('Cache-Aside Pattern (Lazy Loading)');
  
  try {
    const cache = await createMemoryStore({
      maxItems: 50,
      defaultTtl: 60000, // 1 minute
      enableStats: true,
    });
    
    const db = new MockDatabase();
    console.log('✅ Setup: Cache and mock database ready');

    // Cache-aside implementation
    const getUserWithCache = async (userId) => {
      const cacheKey = `user:${userId}`;
      
      // 1. Try cache first
      const cachedResult = await cache.get(cacheKey);
      if (cachedResult.ok && cachedResult.value) {
        return { user: cachedResult.value, source: 'cache' };
      }
      
      // 2. Cache miss - fetch from database
      const user = await db.findUser(userId);
      
      // 3. Store in cache for future requests
      await cache.set(cacheKey, user, { ttlMs: 60000 });
      
      return { user, source: 'database' };
    };

    console.log('\n🔸 Cache-Aside Pattern Demonstration:');
    
    // First access - should hit database
    console.log('   📥 First access to user 1...');
    let result = await getUserWithCache(1);
    console.log(`   ✓ User 1 from ${result.source}: ${result.user.name}`);
    
    // Second access - should hit cache
    console.log('   📥 Second access to user 1...');
    result = await getUserWithCache(1);
    console.log(`   ✓ User 1 from ${result.source}: ${result.user.name}`);
    
    // Access different user - should hit database
    console.log('   📥 First access to user 2...');
    result = await getUserWithCache(2);
    console.log(`   ✓ User 2 from ${result.source}: ${result.user.name}`);
    
    // Show database statistics
    const dbStats = db.getStats();
    console.log('\n📊 Database Impact:');
    console.log(`   • Queries executed: ${dbStats.queryCount}`);
    console.log(`   • Cache hits saved: ${3 - dbStats.queryCount} database calls`);
    
    await cache.close();
    console.log('\n✅ Cache-aside pattern completed');

  } catch (error) {
    console.error('\n❌ Cache-aside pattern failed:', error.message);
    throw error;
  }
}

/**
 * Write-Through Pattern
 */
async function writeThroughPattern() {
  displayHeader('Write-Through Pattern');
  
  try {
    const cache = await createMemoryStore({
      maxItems: 50,
      defaultTtl: 300000, // 5 minutes
      enableStats: true,
    });
    
    const db = new MockDatabase();
    console.log('✅ Setup: Cache and database for write-through pattern');

    // Write-through implementation
    const updateUserWithWriteThrough = async (userId, updates) => {
      const cacheKey = `user:${userId}`;
      
      // 1. Update database first
      const updatedUser = await db.updateUser(userId, updates);
      
      // 2. Update cache immediately
      await cache.set(cacheKey, updatedUser, { ttlMs: 300000 });
      
      return updatedUser;
    };

    const getUserWithCache = async (userId) => {
      const cacheKey = `user:${userId}`;
      const cachedResult = await cache.get(cacheKey);
      
      if (cachedResult.ok && cachedResult.value) {
        return { user: cachedResult.value, source: 'cache' };
      }
      
      const user = await db.findUser(userId);
      await cache.set(cacheKey, user);
      return { user, source: 'database' };
    };

    console.log('\n🔸 Write-Through Pattern Demonstration:');
    
    // Initial read to populate cache
    console.log('   📥 Loading user 3 into cache...');
    let result = await getUserWithCache(3);
    console.log(`   ✓ User 3 loaded: ${result.user.name} (${result.source})`);
    
    // Update through write-through
    console.log('   ✏️  Updating user 3 preferences...');
    const updated = await updateUserWithWriteThrough(3, {
      preferences: {
        theme: 'dark',
        language: 'es',
        notifications: false,
      },
    });
    console.log('   ✓ User 3 updated in database and cache');
    
    // Read again - should hit cache with updated data
    console.log('   📥 Reading updated user 3...');
    result = await getUserWithCache(3);
    console.log(`   ✓ User 3 from ${result.source}: theme=${result.user.preferences.theme}`);
    console.log(`   ✓ Data consistency: ${result.user.preferences.language === 'es' ? 'maintained' : 'broken'}`);
    
    await cache.close();
    console.log('\n✅ Write-through pattern completed');

  } catch (error) {
    console.error('\n❌ Write-through pattern failed:', error.message);
    throw error;
  }
}

/**
 * Cache Invalidation Strategies
 */
async function cacheInvalidationStrategies() {
  displayHeader('Cache Invalidation Strategies');
  
  try {
    const cache = await createMemoryStore({
      maxItems: 100,
      defaultTtl: 300000,
      enableStats: true,
    });
    
    console.log('✅ Cache ready for invalidation strategy testing');

    // 1. Time-based invalidation (TTL)
    console.log('\n🔸 Time-Based Invalidation (TTL):');
    
    await cache.set('ttl:short', { data: 'short-lived' }, { ttlMs: 2000 });
    await cache.set('ttl:long', { data: 'long-lived' }, { ttlMs: 10000 });
    console.log('   ✓ Set items with 2s and 10s TTL');
    
    console.log('   ⏳ Waiting 3 seconds for short TTL expiration...');
    await sleep(3000);
    
    const shortCheck = await cache.get('ttl:short');
    const longCheck = await cache.get('ttl:long');
    console.log(`   ✓ Short TTL: ${shortCheck.ok && shortCheck.value ? 'exists' : 'expired'}`);
    console.log(`   ✓ Long TTL: ${longCheck.ok && longCheck.value ? 'exists' : 'expired'}`);

    // 2. Tag-based invalidation
    console.log('\n🔸 Tag-Based Invalidation:');
    
    // Store items with tags
    await cache.set('product:1', { id: 1, name: 'Laptop' }, {
      tags: ['products', 'electronics', 'inventory'],
    });
    await cache.set('product:2', { id: 2, name: 'Mouse' }, {
      tags: ['products', 'electronics', 'accessories'],
    });
    await cache.set('user:session:1', { userId: 1, token: 'abc' }, {
      tags: ['sessions', 'user:1'],
    });
    
    console.log('   ✓ Stored items with tags: products, electronics, sessions');
    
    // Simulate tag-based invalidation (would need enhanced implementation)
    console.log('   🏷️  Tag-based invalidation would clear items by tags');
    console.log('   💡 Implementation: Track keys by tags, bulk delete on tag invalidation');

    // 3. Version-based invalidation
    console.log('\n🔸 Version-Based Invalidation:');
    
    const versionedKey = 'config:app:v1';
    await cache.set(versionedKey, { version: 1, features: ['feature1'] });
    console.log('   ✓ Stored versioned config (v1)');
    
    // New version invalidates old
    const newVersionKey = 'config:app:v2';
    await cache.set(newVersionKey, { version: 2, features: ['feature1', 'feature2'] });
    await cache.delete(versionedKey); // Invalidate old version
    console.log('   ✓ Updated to v2, invalidated v1');

    // 4. Event-driven invalidation
    console.log('\n🔸 Event-Driven Invalidation Pattern:');
    
    const invalidationMap = new Map();
    
    const registerInvalidationTrigger = (eventType, keys) => {
      if (!invalidationMap.has(eventType)) {
        invalidationMap.set(eventType, new Set());
      }
      keys.forEach(key => invalidationMap.get(eventType).add(key));
    };
    
    const triggerInvalidation = async (eventType) => {
      const keysToInvalidate = invalidationMap.get(eventType);
      if (keysToInvalidate) {
        await cache.mdel(Array.from(keysToInvalidate));
        return keysToInvalidate.size;
      }
      return 0;
    };
    
    // Setup invalidation rules
    await cache.set('user:profile:1', { name: 'User 1' });
    await cache.set('user:preferences:1', { theme: 'dark' });
    await cache.set('user:stats:1', { loginCount: 5 });
    
    registerInvalidationTrigger('user.updated', [
      'user:profile:1',
      'user:preferences:1',
      'user:stats:1',
    ]);
    
    console.log('   ✓ Registered invalidation triggers for user.updated event');
    
    const invalidatedCount = await triggerInvalidation('user.updated');
    console.log(`   ✓ Event-driven invalidation: ${invalidatedCount} keys invalidated`);

    await cache.close();
    console.log('\n✅ Cache invalidation strategies completed');

  } catch (error) {
    console.error('\n❌ Cache invalidation strategies failed:', error.message);
    throw error;
  }
}

/**
 * Bulk Operations and Batch Processing
 */
async function bulkOperationsPattern() {
  displayHeader('Bulk Operations and Batch Processing');
  
  try {
    const cache = await createMemoryStore({
      maxItems: 500,
      defaultTtl: 300000,
      enableStats: true,
    });
    
    const db = new MockDatabase();
    console.log('✅ Setup for bulk operations testing');

    console.log('\n🔸 Bulk Cache Population:');
    
    // Generate bulk data
    const userIds = Array.from({ length: 20 }, (_, i) => i + 1);
    console.log(`   📦 Preparing to cache ${userIds.length} users...`);
    
    // Method 1: Sequential caching (slower)
    console.log('\n   Method 1: Sequential Caching');
    db.reset();
    const sequentialStart = Date.now();
    
    for (const id of userIds.slice(0, 5)) {
      const user = await db.findUser(id);
      await cache.set(`sequential:user:${id}`, user);
    }
    
    const sequentialTime = Date.now() - sequentialStart;
    console.log(`   ✓ Sequential: ${sequentialTime}ms for 5 users (${db.getStats().queryCount} DB queries)`);

    // Method 2: Bulk caching (faster)
    console.log('\n   Method 2: Bulk Caching');
    db.reset();
    const bulkStart = Date.now();
    
    const bulkUserIds = userIds.slice(5, 15);
    const users = await db.findMultipleUsers(bulkUserIds);
    const bulkOperations = users.map(user => ({
      key: `bulk:user:${user.id}`,
      value: user,
    }));
    
    await cache.mset(bulkOperations);
    const bulkTime = Date.now() - bulkStart;
    console.log(`   ✓ Bulk: ${bulkTime}ms for 10 users (${db.getStats().queryCount} DB queries)`);

    // Method 3: Parallel caching with cache service
    console.log('\n   Method 3: Parallel Cache Service');
    db.reset();
    const parallelStart = Date.now();
    
    const parallelInputs = userIds.slice(15, 20).map(id => ({
      store: cache,
      key: `parallel:user:${id}`,
      fetcher: () => db.findUser(id),
      options: { ttlMs: 300000 },
    }));
    
    const parallelResult = await cacheMultipleItems(parallelInputs);
    const parallelTime = Date.now() - parallelStart;
    
    if (parallelResult.ok) {
      console.log(`   ✓ Parallel: ${parallelTime}ms for ${parallelResult.value.size} users`);
      console.log(`   ✓ All successful: ${Array.from(parallelResult.value.values()).every(r => r.ok)}`);
    }

    console.log('\n📊 Performance Comparison:');
    console.log(`   • Sequential: ${(sequentialTime / 5).toFixed(1)}ms per user`);
    console.log(`   • Bulk: ${(bulkTime / 10).toFixed(1)}ms per user`);
    console.log(`   • Parallel: ${(parallelTime / 5).toFixed(1)}ms per user`);

    // Bulk retrieval test
    console.log('\n🔸 Bulk Retrieval:');
    
    const retrievalKeys = [
      'sequential:user:1', 'sequential:user:2',
      'bulk:user:6', 'bulk:user:7', 'bulk:user:8',
      'parallel:user:16', 'parallel:user:17',
    ];
    
    const retrievalStart = Date.now();
    const bulkRetrievalResult = await cache.mget(retrievalKeys);
    const retrievalTime = Date.now() - retrievalStart;
    
    if (bulkRetrievalResult.ok) {
      const hitCount = Array.from(bulkRetrievalResult.value.values()).filter(Boolean).length;
      console.log(`   ✓ Bulk retrieval: ${retrievalTime}ms for ${retrievalKeys.length} keys`);
      console.log(`   ✓ Cache hits: ${hitCount}/${retrievalKeys.length}`);
    }

    await cache.close();
    console.log('\n✅ Bulk operations pattern completed');

  } catch (error) {
    console.error('\n❌ Bulk operations pattern failed:', error.message);
    throw error;
  }
}

/**
 * Production Optimization Patterns
 */
async function productionOptimizationPatterns() {
  displayHeader('Production Optimization Patterns');
  
  try {
    console.log('🏭 Demonstrating production-ready optimization patterns...');

    // 1. Production store with fallback
    console.log('\n🔸 Production Store with Fallback:');
    
    const prodStore = await createProductionStore('optimization-demo');
    console.log('   ✅ Production store created (Redis with memory fallback)');
    
    // Health check pattern
    const healthResult = await prodStore.ping();
    console.log(`   ✓ Health check: ${healthResult.ok ? 'healthy' : 'unhealthy'}`);

    // 2. Intelligent caching with cache-aside and write-through
    console.log('\n🔸 Intelligent Caching Strategy:');
    
    const intelligentCache = async (key, fetcher, options = {}) => {
      const {
        ttlMs = 300000,
        maxRetries = 3,
        retryDelayMs = 1000,
        useWriteThrough = false,
      } = options;
      
      // Use cache service with retry logic
      return await cacheItem({
        store: prodStore,
        key,
        fetcher,
        options: {
          ttlMs,
          maxRetries,
          retryDelayMs,
          tags: ['intelligent-cache'],
        },
      });
    };
    
    // Test intelligent caching
    const intelligentResult = await intelligentCache(
      'api:weather:optimized',
      async () => {
        await sleep(100);
        return {
          temperature: 25,
          condition: 'Sunny',
          humidity: 60,
          timestamp: new Date().toISOString(),
        };
      },
      {
        ttlMs: 600000, // 10 minutes
        maxRetries: 3,
      }
    );
    
    if (intelligentResult.ok) {
      console.log('   ✓ Intelligent cache result:', {
        temp: intelligentResult.value.value.temperature,
        fromCache: intelligentResult.value.fromCache,
        operationTime: `${intelligentResult.value.metadata.operationTimeMs}ms`,
      });
    }

    // 3. Cache warming and preloading
    console.log('\n🔸 Cache Warming Strategy:');
    
    const warmupStrategy = async () => {
      const criticalData = [
        { key: 'config:app:global', fetcher: () => ({ version: '1.0', theme: 'default' }) },
        { key: 'config:features', fetcher: () => ({ featureFlags: ['feature1', 'feature2'] }) },
        { key: 'template:header', fetcher: () => ({ html: '<header>App</header>' }) },
        { key: 'template:footer', fetcher: () => ({ html: '<footer>© 2024</footer>' }) },
      ];
      
      console.log(`   🔥 Warming up ${criticalData.length} critical cache entries...`);
      
      const warmupInputs = criticalData.map(item => ({
        store: prodStore,
        key: item.key,
        fetcher: item.fetcher,
        options: { ttlMs: 30 * 60 * 1000 }, // 30 minutes
      }));
      
      const warmupResult = await cacheMultipleItems(warmupInputs);
      return warmupResult.ok ? warmupResult.value.size : 0;
    };
    
    const warmedCount = await warmupStrategy();
    console.log(`   ✓ Warmed up ${warmedCount} cache entries`);

    // 4. Circuit breaker pattern for cache failures
    console.log('\n🔸 Circuit Breaker Pattern:');
    
    class CacheCircuitBreaker {
      constructor(failureThreshold = 5, resetTimeoutMs = 30000) {
        this.failureCount = 0;
        this.failureThreshold = failureThreshold;
        this.resetTimeoutMs = resetTimeoutMs;
        this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
        this.lastFailureTime = null;
      }
      
      async execute(operation) {
        if (this.state === 'OPEN') {
          if (Date.now() - this.lastFailureTime > this.resetTimeoutMs) {
            this.state = 'HALF_OPEN';
            console.log('     🔄 Circuit breaker: HALF_OPEN (testing)');
          } else {
            throw new Error('Circuit breaker OPEN - cache unavailable');
          }
        }
        
        try {
          const result = await operation();
          
          if (this.state === 'HALF_OPEN') {
            this.state = 'CLOSED';
            this.failureCount = 0;
            console.log('     ✅ Circuit breaker: CLOSED (recovered)');
          }
          
          return result;
        } catch (error) {
          this.failureCount++;
          this.lastFailureTime = Date.now();
          
          if (this.failureCount >= this.failureThreshold) {
            this.state = 'OPEN';
            console.log('     ⚠️  Circuit breaker: OPEN (too many failures)');
          }
          
          throw error;
        }
      }
    }
    
    const circuitBreaker = new CacheCircuitBreaker(3, 5000);
    
    const protectedCacheOperation = async (key, value) => {
      return await circuitBreaker.execute(async () => {
        return await prodStore.set(key, value);
      });
    };
    
    try {
      await protectedCacheOperation('circuit:test', { test: true });
      console.log('   ✓ Circuit breaker: Normal operation successful');
    } catch (error) {
      console.log(`   ⚠️  Circuit breaker: ${error.message}`);
    }

    // 5. Performance monitoring
    console.log('\n📊 Performance Monitoring:');
    
    const statsResult = await prodStore.getStats();
    if (statsResult.ok) {
      const stats = statsResult.value;
      console.log('   📈 Cache Performance Metrics:');
      console.log(`     • Hit Ratio: ${(stats.hitRatio * 100).toFixed(1)}%`);
      console.log(`     • Key Count: ${stats.keyCount}`);
      console.log(`     • Memory Usage: ${(stats.memoryUsageBytes / 1024 / 1024).toFixed(2)} MB`);
      
      // Performance recommendations
      if (stats.hitRatio < 0.8) {
        console.log('   💡 Recommendation: Hit ratio below 80% - consider increasing TTL');
      }
      if (stats.keyCount > 10000) {
        console.log('   💡 Recommendation: High key count - implement cleanup strategy');
      }
    }

    await prodStore.close();
    console.log('\n✅ Production optimization patterns completed');

  } catch (error) {
    console.error('\n❌ Production optimization patterns failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all advanced pattern examples
 */
async function runAdvancedPatterns() {
  console.log('🚀 eGenomeAI Cache Library - Advanced Patterns Examples\n');
  console.log('This demo shows enterprise-grade caching patterns and optimization strategies.');
  
  try {
    await cacheAsidePattern();
    await writeThroughPattern();
    await cacheInvalidationStrategies();
    await bulkOperationsPattern();
    await productionOptimizationPatterns();
    
    console.log('\n🎉 All advanced patterns completed successfully!');
    console.log('\n🚀 Key Patterns Demonstrated:');
    console.log('  📥 Cache-Aside: Lazy loading with database fallback');
    console.log('  📤 Write-Through: Immediate cache updates on writes');
    console.log('  🏷️  Tag-Based Invalidation: Bulk invalidation by categories');
    console.log('  📦 Bulk Operations: Efficient batch processing');
    console.log('  🏭 Production Optimization: Circuit breakers, monitoring');
    console.log('  ⚡ Performance Patterns: Warming, preloading, fallbacks');
    
    console.log('\n🔗 Next steps:');
    console.log('  • Monitor cache statistics: npm run statistics');
    console.log('  • Run comprehensive demo: npm run demo');
    console.log('  • Explore multi-tier caching: npm run multi-tier');
    process.exit(1);
    
  } catch (error) {
    console.error('\n💥 Advanced patterns demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAdvancedPatterns();
}

export {
  runAdvancedPatterns,
  cacheAsidePattern,
  writeThroughPattern,
  cacheInvalidationStrategies,
  bulkOperationsPattern,
  productionOptimizationPatterns,
};
