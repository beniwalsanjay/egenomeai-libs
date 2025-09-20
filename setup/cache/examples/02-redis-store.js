#!/usr/bin/env node

/**
 * @file Redis Store Examples
 * This script demonstrates Redis-specific cache operations using the eGenomeAI cache library.
 * Shows Redis configuration, persistence, and advanced features.
 */

import {
  createRedisStore,
  createStoreFromUrl,
  cacheItem,
  StoreType,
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
  console.log(`🔴 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Check if Redis is available
 */
async function checkRedisAvailability() {
  displayHeader('Redis Availability Check');
  
  try {
    console.log('🔍 Checking Redis connection at localhost:6379...');
    
    const store = await createRedisStore({
      host: 'localhost',
      port: 6379,
      connectTimeoutMs: 5000,
      commandTimeoutMs: 3000,
    });

    const pingResult = await store.ping();
    if (!pingResult.ok) {
      throw new Error('Redis ping failed');
    }

    console.log('✅ Redis is available and responding');
    console.log('✅ Connection test successful');
    
    await store.close();
    return true;
    
  } catch (error) {
    console.error('❌ Redis is not available:', error.message);
    console.error('\n🔧 To fix this:');
    console.error('  1. Make sure Docker is running');
    console.error('  2. Start Redis: docker-compose up -d');
    console.error('  3. Wait for Redis to be ready');
    console.error('  4. Run this example again');
    return false;
  }
}

/**
 * Basic Redis Store Operations
 */
async function redisStoreBasics() {
  displayHeader('Redis Store - Basic Operations');
  
  try {
    // Create Redis store with configuration
    const store = await createRedisStore({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'egenome:cache:', // Namespace all keys
      commandTimeoutMs: 5000,
      maxRetriesPerRequest: 3,
    });

    console.log('✅ Redis store created with configuration');

    // 1. Basic persistence test
    console.log('\n🔸 Redis Persistence Test:');
    
    const persistentData = {
      userId: 'user_789',
      profile: {
        name: 'Alice Smith',
        email: 'alice@example.com',
        preferences: {
          theme: 'dark',
          language: 'en',
          notifications: true,
        },
      },
      lastLogin: new Date().toISOString(),
    };

    await store.set('persistent:user:789', persistentData, {
      ttlMs: 300000, // 5 minutes
    });
    console.log('   ✓ Stored user profile in Redis');

    // Verify data was stored
    const retrievedResult = await store.get('persistent:user:789');
    if (retrievedResult.ok && retrievedResult.value) {
      console.log('   ✓ Retrieved user profile:', retrievedResult.value.profile.name);
      console.log('   ✓ Data persisted correctly in Redis');
    }

    // 2. Large data handling
    console.log('\n🔸 Large Data Handling:');
    
    const largeData = {
      id: 'dataset_001',
      metadata: {
        size: '10MB',
        format: 'JSON',
        created: new Date().toISOString(),
      },
      items: Array.from({ length: 1000 }, (_, i) => ({
        id: i + 1,
        value: `item_${i + 1}`,
        data: Math.random().toString(36).repeat(100), // ~3.6KB per item
      })),
    };

    console.log(`   📦 Storing large dataset (${JSON.stringify(largeData).length} bytes)`);
    
    const startTime = Date.now();
    await store.set('large:dataset:001', largeData, {
      ttlMs: 600000, // 10 minutes
    });
    const storeTime = Date.now() - startTime;
    
    console.log(`   ✓ Large data stored in ${storeTime}ms`);

    const retrieveStartTime = Date.now();
    const largeResult = await store.get('large:dataset:001');
    const retrieveTime = Date.now() - retrieveStartTime;
    
    if (largeResult.ok && largeResult.value) {
      console.log(`   ✓ Large data retrieved in ${retrieveTime}ms`);
      console.log(`   ✓ Data integrity: ${largeResult.value.items.length} items`);
    }

    // 3. Redis-specific operations
    console.log('\n🔸 Redis-Specific Features:');
    
    // Batch operations with Redis
    const redisBatch = [
      { key: 'redis:counter:page_views', value: 1247 },
      { key: 'redis:counter:user_logins', value: 89 },
      { key: 'redis:counter:api_calls', value: 3456 },
      { key: 'redis:status:server', value: 'healthy' },
      { key: 'redis:config:max_connections', value: 100 },
    ];

    await store.mset(redisBatch);
    console.log('   ✓ Batch stored 5 Redis entries');

    // Pattern-based key retrieval
    const counterKeys = ['redis:counter:page_views', 'redis:counter:user_logins'];
    const countersResult = await store.mget(counterKeys);
    
    if (countersResult.ok) {
      console.log('   ✓ Retrieved counters:');
      for (const [key, value] of countersResult.value.entries()) {
        console.log(`     - ${key.replace('redis:counter:', '')}: ${value}`);
      }
    }

    // 4. TTL and expiration
    console.log('\n🔸 TTL and Expiration Management:');
    
    await store.set('temp:session:xyz789', { sessionId: 'xyz789', active: true }, {
      ttlMs: 3000, // 3 seconds
    });
    console.log('   ✓ Set temporary session (3s TTL)');

    // Check existence before expiration
    let sessionExists = await store.has('temp:session:xyz789');
    console.log(`   ✓ Session exists: ${sessionExists.ok ? sessionExists.value : false}`);

    console.log('   ⏳ Waiting for expiration...');
    await sleep(4000);

    // Check existence after expiration
    sessionExists = await store.has('temp:session:xyz789');
    console.log(`   ✓ Session after expiration: ${sessionExists.ok ? sessionExists.value : false}`);

    // Get Redis store statistics
    const statsResult = await store.getStats();
    if (statsResult.ok) {
      console.log('\n📊 Redis Store Statistics:');
      console.log(`   • Key Count: ${statsResult.value.keyCount}`);
      console.log(`   • Hit Ratio: ${(statsResult.value.hitRatio * 100).toFixed(1)}%`);
      console.log(`   • Memory Usage: ${(statsResult.value.memoryUsageBytes / 1024 / 1024).toFixed(2)} MB`);
    }

    await store.close();
    console.log('\n✅ Redis store operations completed successfully');

  } catch (error) {
    console.error('\n❌ Redis store operations failed:', error.message);
    throw error;
  }
}

/**
 * Redis Configuration Examples
 */
async function redisConfigurationExamples() {
  displayHeader('Redis Configuration Examples');
  
  try {
    console.log('🔸 Different Redis Configuration Methods:');

    // 1. URL-based configuration
    console.log('\n   Method 1: URL Configuration');
    const urlStore = await createStoreFromUrl('redis://localhost:6379/0');
    
    await urlStore.set('url:config:test', { method: 'URL' });
    const urlResult = await urlStore.get('url:config:test');
    console.log(`   ✓ URL store test: ${urlResult.ok ? urlResult.value.method : 'failed'}`);
    await urlStore.close();

    // 2. Detailed configuration
    console.log('\n   Method 2: Detailed Configuration');
    const detailedStore = await createRedisStore({
      host: 'localhost',
      port: 6379,
      db: 1, // Use different database
      keyPrefix: 'detailed:',
      connectTimeoutMs: 10000,
      commandTimeoutMs: 5000,
      maxRetriesPerRequest: 5,
      retryDelayOnFailover: 200,
    });

    await detailedStore.set('config:test', { method: 'detailed', db: 1 });
    const detailedResult = await detailedStore.get('config:test');
    console.log(`   ✓ Detailed store test: ${detailedResult.ok ? detailedResult.value.method : 'failed'}`);
    await detailedStore.close();

    // 3. Performance optimized configuration
    console.log('\n   Method 3: Performance Optimized');
    const perfStore = await createRedisStore({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'perf:',
      lazyConnect: true,
      maxRetriesPerRequest: 1, // Fast fail
      commandTimeoutMs: 1000, // Quick operations
    });

    const perfStart = Date.now();
    await perfStore.set('speed:test', { timestamp: Date.now() });
    const perfResult = await perfStore.get('speed:test');
    const perfTime = Date.now() - perfStart;
    
    console.log(`   ✓ Performance test: ${perfTime}ms`);
    console.log(`   ✓ Data: ${perfResult.ok ? 'retrieved successfully' : 'failed'}`);
    await perfStore.close();

    console.log('\n✅ Redis configuration examples completed');

  } catch (error) {
    console.error('\n❌ Redis configuration examples failed:', error.message);
    throw error;
  }
}

/**
 * Redis Production Patterns
 */
async function redisProductionPatterns() {
  displayHeader('Redis Production Patterns');
  
  try {
    const store = await createRedisStore({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'prod:',
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
    });

    console.log('✅ Production Redis store created');

    // 1. Health monitoring
    console.log('\n🔸 Health Monitoring:');
    
    const healthCheck = async () => {
      const pingResult = await store.ping();
      const statsResult = await store.getStats();
      
      return {
        ping: pingResult.ok,
        stats: statsResult.ok ? {
          keyCount: statsResult.value.keyCount,
          hitRatio: statsResult.value.hitRatio,
          memoryUsage: statsResult.value.memoryUsageBytes,
        } : null,
      };
    };

    const health = await healthCheck();
    console.log('   ✓ Health check result:', {
      redis_ping: health.ping ? 'OK' : 'FAIL',
      key_count: health.stats?.keyCount || 0,
      hit_ratio: health.stats ? `${(health.stats.hitRatio * 100).toFixed(1)}%` : 'N/A',
    });

    // 2. Cache warming
    console.log('\n🔸 Cache Warming Strategy:');
    
    const warmupData = [
      { key: 'cache:user:popular:1', value: { id: 1, name: 'Popular User 1' }},
      { key: 'cache:product:trending:1', value: { id: 1, name: 'Trending Product' }},
      { key: 'cache:config:app', value: { version: '1.0.0', features: ['feature1', 'feature2'] }},
      { key: 'cache:template:header', value: { html: '<header>App</header>' }},
    ];

    console.log('   📦 Warming up cache with frequently accessed data...');
    await store.mset(warmupData);
    console.log(`   ✓ Warmed up ${warmupData.length} cache entries`);

    // 3. Error handling and fallbacks
    console.log('\n🔸 Error Handling & Fallbacks:');
    
    const robustCacheOperation = async (key, fetcher) => {
      try {
        // Try to get from Redis first
        const cacheResult = await store.get(key);
        if (cacheResult.ok && cacheResult.value !== undefined) {
          return { value: cacheResult.value, source: 'redis' };
        }

        // Cache miss - fetch and store
        const fetchedValue = await fetcher();
        await store.set(key, fetchedValue, { ttlMs: 60000 });
        return { value: fetchedValue, source: 'fetched' };
        
      } catch (error) {
        console.warn(`   ⚠️  Redis error for key ${key}:`, error.message);
        
        // Fallback to direct fetch without caching
        const fallbackValue = await fetcher();
        return { value: fallbackValue, source: 'fallback' };
      }
    };

    const robustResult = await robustCacheOperation(
      'api:weather:robust',
      async () => {
        await sleep(50); // Simulate API call
        return { temperature: 22, condition: 'Sunny', cached: false };
      }
    );

    console.log('   ✓ Robust operation result:', {
      temp: robustResult.value.temperature,
      source: robustResult.source,
    });

    // 4. Cleanup operations
    console.log('\n🔸 Cleanup Operations:');
    
    // Get all keys matching pattern (for demo purposes, we'll just clean up our test keys)
    const allKeys = await store.keys();
    if (allKeys.ok) {
      const testKeys = allKeys.value.filter(key => key.includes('temp:') || key.includes('cache:'));
      console.log(`   🧹 Found ${testKeys.length} temporary keys to clean up`);
      
      if (testKeys.length > 0) {
        await store.mdel(testKeys);
        console.log(`   ✓ Cleaned up ${testKeys.length} temporary keys`);
      }
    }

    await store.close();
    console.log('\n✅ Redis production patterns completed');

  } catch (error) {
    console.error('\n❌ Redis production patterns failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all Redis examples
 */
async function runRedisExamples() {
  console.log('🚀 eGenomeAI Cache Library - Redis Store Examples\n');
  console.log('This demo shows Redis-specific cache operations and production patterns.');
  
  try {
    // Check Redis availability first
    const redisAvailable = await checkRedisAvailability();
    if (!redisAvailable) {
      console.error('\n💥 Redis is not available. Cannot continue with Redis examples.');
      process.exit(1);
    }

    await redisStoreBasics();
    await redisConfigurationExamples();
    await redisProductionPatterns();
    
    console.log('\n🎉 All Redis examples completed successfully!');
    console.log('\n🚀 Next steps:');
    console.log('  • Try multi-tier caching: npm run multi-tier');
    console.log('  • Explore advanced patterns: npm run advanced-patterns');
    console.log('  • View Redis data: http://localhost:5540 (RedisInsight)');
    process.exit(1);
  } catch (error) {
    console.error('\n💥 Redis examples failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runRedisExamples();
}

export {
  runRedisExamples,
  checkRedisAvailability,
  redisStoreBasics,
  redisConfigurationExamples,
  redisProductionPatterns,
};
