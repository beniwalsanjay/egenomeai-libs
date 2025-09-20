#!/usr/bin/env node

/**
 * @file Multi-Tier Cache Examples
 * This script demonstrates multi-tier caching with L1 (memory) and L2 (Redis) stores.
 * Shows cache promotion, write strategies, and performance optimization patterns.
 */

import {
  createMemoryStore,
  createRedisStore,
  StoreFactory,
  StoreType,
  cacheItem,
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
  console.log(`🏗️  ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Performance measurement helper
 */
class PerformanceTracker {
  constructor() {
    this.measurements = {};
  }

  start(operation) {
    this.measurements[operation] = Date.now();
  }

  end(operation) {
    if (this.measurements[operation]) {
      const duration = Date.now() - this.measurements[operation];
      delete this.measurements[operation];
      return duration;
    }
    return 0;
  }
}

/**
 * Check Redis availability for L2 cache
 */
async function checkL2Availability() {
  displayHeader('L2 Cache (Redis) Availability Check');
  
  try {
    console.log('🔍 Checking Redis availability for L2 cache...');
    
    const redisStore = await createRedisStore({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'l2:',
      connectTimeoutMs: 5000,
    });

    const pingResult = await redisStore.ping();
    if (!pingResult.ok) {
      throw new Error('Redis ping failed');
    }

    console.log('✅ Redis L2 cache is available');
    await redisStore.close();
    return true;
    
  } catch (error) {
    console.error('❌ Redis L2 cache not available:', error.message);
    console.error('\n🔧 To enable L2 caching:');
    console.error('  1. Start Redis: docker-compose up -d');
    console.error('  2. Wait for Redis to be ready');
    console.error('  3. Run this example again');
    return false;
  }
}

/**
 * Create Multi-Tier Store
 */
async function createMultiTierStore() {
  // L1 Cache: Fast in-memory store
  const l1Cache = await createMemoryStore({
    maxItems: 100,
    defaultTtl: 2 * 60 * 1000, // 2 minutes
    enableStats: true,
    autoCleanup: true,
  });

  // L2 Cache: Persistent Redis store
  const l2Cache = await createRedisStore({
    host: 'localhost',
    port: 6379,
    keyPrefix: 'l2:multi:',
    commandTimeoutMs: 3000,
    maxRetriesPerRequest: 3,
  });

  // Use StoreFactory to create multi-tier store
  const factory = new StoreFactory(
    { debug: () => {}, info: () => {}, warn: () => {}, error: console.error },
    { getConfig: () => ({}) }
  );

  const multiTierStore = await factory.createStore({
    type: StoreType.MULTI_TIER,
    multiTierConfig: {
      l1TtlMs: 2 * 60 * 1000,     // 2 minutes in L1
      l2TtlMs: 30 * 60 * 1000,    // 30 minutes in L2
      populateL1OnL2Hit: true,    // Promote L2 hits to L1
      writeThrough: true,         // Write to both L1 and L2
      writeBehind: false,         // Synchronous writes
    },
    namespace: 'multi-tier-demo',
  });

  return { multiTierStore, l1Cache, l2Cache };
}

/**
 * Basic Multi-Tier Operations
 */
async function basicMultiTierOperations() {
  displayHeader('Basic Multi-Tier Operations');
  
  try {
    const { multiTierStore, l1Cache, l2Cache } = await createMultiTierStore();
    const tracker = new PerformanceTracker();

    console.log('✅ Multi-tier store created (L1: Memory, L2: Redis)');

    // 1. First write - goes to both L1 and L2
    console.log('\n🔸 Initial Write (L1 + L2):');
    
    tracker.start('initial_write');
    await multiTierStore.set('user:profile:123', {
      id: 123,
      name: 'John Doe',
      email: 'john@example.com',
      avatar: 'https://example.com/avatar.jpg',
      preferences: {
        theme: 'dark',
        language: 'en',
        notifications: {
          email: true,
          push: false,
          sms: true,
        },
      },
      lastSeen: new Date().toISOString(),
    });
    const writeTime = tracker.end('initial_write');
    
    console.log(`   ✓ User profile written to multi-tier cache (${writeTime}ms)`);

    // 2. First read - should hit L1 (fastest)
    console.log('\n🔸 L1 Cache Hit:');
    
    tracker.start('l1_hit');
    const l1Result = await multiTierStore.get('user:profile:123');
    const l1Time = tracker.end('l1_hit');
    
    if (l1Result.ok && l1Result.value) {
      console.log(`   ✓ L1 hit: Retrieved ${l1Result.value.name} (${l1Time}ms)`);
    }

    // 3. Clear L1 cache to test L2 promotion
    console.log('\n🔸 L2 Cache Hit with L1 Promotion:');
    
    // Manually clear L1 to simulate expiration
    await l1Cache.delete('user:profile:123');
    console.log('   🗑️  Cleared L1 cache to simulate expiration');

    tracker.start('l2_hit');
    const l2Result = await multiTierStore.get('user:profile:123');
    const l2Time = tracker.end('l2_hit');
    
    if (l2Result.ok && l2Result.value) {
      console.log(`   ✓ L2 hit: Retrieved ${l2Result.value.name} (${l2Time}ms)`);
      console.log('   📈 Data promoted back to L1 automatically');
    }

    // 4. Verify promotion worked - next read should be fast again
    tracker.start('promoted_hit');
    const promotedResult = await multiTierStore.get('user:profile:123');
    const promotedTime = tracker.end('promoted_hit');
    
    if (promotedResult.ok && promotedResult.value) {
      console.log(`   ✓ Promoted hit: Retrieved ${promotedResult.value.name} (${promotedTime}ms)`);
      console.log(`   ⚡ Performance improvement: ${l2Time - promotedTime}ms faster`);
    }

    await multiTierStore.close();
    await l1Cache.close();
    await l2Cache.close();
    
    console.log('\n✅ Basic multi-tier operations completed');

  } catch (error) {
    console.error('\n❌ Basic multi-tier operations failed:', error.message);
    throw error;
  }
}

/**
 * Cache Performance Comparison
 */
async function cachePerformanceComparison() {
  displayHeader('Cache Performance Comparison');
  
  try {
    const { multiTierStore, l1Cache, l2Cache } = await createMultiTierStore();
    const tracker = new PerformanceTracker();

    console.log('🏃‍♂️ Running performance comparison across cache tiers...');

    // Test data
    const testData = {
      dataset: 'performance_test',
      records: Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        value: `record_${i + 1}`,
        data: Math.random().toString(36).repeat(50), // ~1.8KB per record
      })),
      metadata: {
        generated: new Date().toISOString(),
        size: '~180KB',
      },
    };

    console.log(`\n📊 Test data: ${JSON.stringify(testData).length} bytes`);

    // 1. L1 (Memory) Performance
    console.log('\n🔸 L1 (Memory) Performance:');
    
    tracker.start('l1_write');
    await l1Cache.set('perf:test:l1', testData);
    const l1WriteTime = tracker.end('l1_write');
    
    tracker.start('l1_read');
    const l1ReadResult = await l1Cache.get('perf:test:l1');
    const l1ReadTime = tracker.end('l1_read');
    
    console.log(`   • Write: ${l1WriteTime}ms`);
    console.log(`   • Read: ${l1ReadTime}ms`);
    console.log(`   • Data integrity: ${l1ReadResult.ok ? '✓' : '❌'}`);

    // 2. L2 (Redis) Performance
    console.log('\n🔸 L2 (Redis) Performance:');
    
    tracker.start('l2_write');
    await l2Cache.set('perf:test:l2', testData);
    const l2WriteTime = tracker.end('l2_write');
    
    tracker.start('l2_read');
    const l2ReadResult = await l2Cache.get('perf:test:l2');
    const l2ReadTime = tracker.end('l2_read');
    
    console.log(`   • Write: ${l2WriteTime}ms`);
    console.log(`   • Read: ${l2ReadTime}ms`);
    console.log(`   • Data integrity: ${l2ReadResult.ok ? '✓' : '❌'}`);

    // 3. Multi-Tier Performance
    console.log('\n🔸 Multi-Tier Performance:');
    
    tracker.start('multi_write');
    await multiTierStore.set('perf:test:multi', testData);
    const multiWriteTime = tracker.end('multi_write');
    
    tracker.start('multi_read_l1');
    const multiReadL1Result = await multiTierStore.get('perf:test:multi');
    const multiReadL1Time = tracker.end('multi_read_l1');
    
    // Clear L1 and test L2 read
    await l1Cache.delete('perf:test:multi');
    
    tracker.start('multi_read_l2');
    const multiReadL2Result = await multiTierStore.get('perf:test:multi');
    const multiReadL2Time = tracker.end('multi_read_l2');
    
    console.log(`   • Write: ${multiWriteTime}ms`);
    console.log(`   • Read (L1 hit): ${multiReadL1Time}ms`);
    console.log(`   • Read (L2 hit): ${multiReadL2Time}ms`);
    console.log(`   • Data integrity: ${multiReadL1Result.ok && multiReadL2Result.ok ? '✓' : '❌'}`);

    // 4. Performance Summary
    console.log('\n📈 Performance Summary:');
    console.log(`   L1 vs L2 read speed: ${l2ReadTime / l1ReadTime}x faster`);
    console.log(`   Multi-tier L1 hit: ~${l1ReadTime}ms (expected)`);
    console.log(`   Multi-tier L2 hit: ~${l2ReadTime}ms (expected)`);
    console.log(`   Write overhead: ${multiWriteTime - l1WriteTime}ms (L2 persistence cost)`);

    await multiTierStore.close();
    await l1Cache.close();
    await l2Cache.close();
    
    console.log('\n✅ Performance comparison completed');

  } catch (error) {
    console.error('\n❌ Performance comparison failed:', error.message);
    throw error;
  }
}

/**
 * Multi-Tier with Cache Item Service
 */
async function multiTierWithCacheService() {
  displayHeader('Multi-Tier with Cache Item Service');
  
  try {
    const { multiTierStore } = await createMultiTierStore();
    const tracker = new PerformanceTracker();

    console.log('✅ Multi-tier store ready for cache service integration');

    // 1. Cache with expensive computation
    console.log('\n🔸 Expensive Computation Caching:');
    
    const expensiveComputation = async (input) => {
      console.log(`   🔧 Running expensive computation for: ${input}`);
      
      // Simulate expensive operation (data processing, API calls, etc.)
      await sleep(500);
      
      return {
        input,
        result: {
          processedAt: new Date().toISOString(),
          computationId: Math.random().toString(36).substr(2, 9),
          data: Array.from({ length: 50 }, (_, i) => ({
            index: i,
            value: Math.random() * 1000,
            processed: true,
          })),
          summary: {
            total: 50,
            average: Math.random() * 500,
            max: Math.random() * 1000,
            min: Math.random() * 100,
          },
        },
        computationTimeMs: 500,
      };
    };

    // First call - will execute computation and cache in both L1 and L2
    tracker.start('first_computation');
    const firstResult = await cacheItem({
      store: multiTierStore,
      key: 'computation:complex:analysis:v1',
      fetcher: () => expensiveComputation('dataset_v1'),
      options: {
        ttlMs: 10 * 60 * 1000, // 10 minutes
        maxRetries: 2,
        retryDelayMs: 1000,
        tags: ['computation', 'analysis', 'expensive'],
      },
    });
    const firstTime = tracker.end('first_computation');

    if (firstResult.ok) {
      console.log('   ✓ First call result:', {
        computed: firstResult.value.value.result.computationId,
        fromCache: firstResult.value.fromCache,
        totalTime: `${firstTime}ms`,
        operationTime: `${firstResult.value.metadata.operationTimeMs}ms`,
      });
    }

    // Second call - should hit L1 cache
    tracker.start('second_computation');
    const secondResult = await cacheItem({
      store: multiTierStore,
      key: 'computation:complex:analysis:v1',
      fetcher: () => expensiveComputation('should_not_execute'),
    });
    const secondTime = tracker.end('second_computation');

    if (secondResult.ok) {
      console.log('   ✓ Second call result:', {
        computed: secondResult.value.value.result.computationId,
        fromCache: secondResult.value.fromCache,
        totalTime: `${secondTime}ms`,
        speedup: `${Math.round(firstTime / secondTime)}x faster`,
      });
    }

    // 2. Multiple parallel cache operations
    console.log('\n🔸 Parallel Multi-Tier Operations:');
    
    const parallelOperations = [
      {
        key: 'api:user:1',
        fetcher: async () => {
          await sleep(100);
          return { id: 1, name: 'User 1', role: 'admin' };
        },
      },
      {
        key: 'api:user:2',
        fetcher: async () => {
          await sleep(150);
          return { id: 2, name: 'User 2', role: 'user' };
        },
      },
      {
        key: 'api:config:app',
        fetcher: async () => {
          await sleep(80);
          return { version: '2.1.0', features: ['feature1', 'feature2'] };
        },
      },
    ];

    tracker.start('parallel_operations');
    const parallelPromises = parallelOperations.map(op =>
      cacheItem({
        store: multiTierStore,
        key: op.key,
        fetcher: op.fetcher,
        options: { ttlMs: 5 * 60 * 1000 },
      })
    );

    const parallelResults = await Promise.all(parallelPromises);
    const parallelTime = tracker.end('parallel_operations');

    console.log(`   ✓ Completed ${parallelResults.length} parallel operations in ${parallelTime}ms`);
    parallelResults.forEach((result, index) => {
      if (result.ok) {
        const op = parallelOperations[index];
        console.log(`     - ${op.key}: ${result.value.fromCache ? 'cached' : 'fetched'}`);
      }
    });

    await multiTierStore.close();
    console.log('\n✅ Multi-tier cache service integration completed');

  } catch (error) {
    console.error('\n❌ Multi-tier cache service failed:', error.message);
    throw error;
  }
}

/**
 * Cache Eviction and Lifecycle Management
 */
async function cacheLifecycleManagement() {
  displayHeader('Cache Lifecycle Management');
  
  try {
    const { multiTierStore, l1Cache, l2Cache } = await createMultiTierStore();

    console.log('♻️ Demonstrating cache lifecycle and eviction patterns...');

    // 1. TTL-based expiration at different tiers
    console.log('\n🔸 TTL-Based Expiration:');
    
    // Short TTL in L1, longer in L2
    await multiTierStore.set('lifecycle:short', { data: 'short_ttl' }, {
      ttlMs: 2000, // 2 seconds
    });
    
    await multiTierStore.set('lifecycle:long', { data: 'long_ttl' }, {
      ttlMs: 10000, // 10 seconds
    });
    
    console.log('   ✓ Set items with different TTLs');
    console.log('   ⏳ Waiting for short TTL expiration...');
    
    await sleep(3000);
    
    const shortCheck = await multiTierStore.get('lifecycle:short');
    const longCheck = await multiTierStore.get('lifecycle:long');
    
    console.log(`   ✓ Short TTL item: ${shortCheck.ok && shortCheck.value ? 'exists' : 'expired'}`);
    console.log(`   ✓ Long TTL item: ${longCheck.ok && longCheck.value ? 'exists' : 'expired'}`);

    // 2. Manual cache invalidation
    console.log('\n🔸 Manual Cache Invalidation:');
    
    await multiTierStore.set('invalidate:test', { version: 1 });
    console.log('   ✓ Set cache item for invalidation test');
    
    // Delete from multi-tier (should remove from both L1 and L2)
    await multiTierStore.delete('invalidate:test');
    console.log('   🗑️  Invalidated cache item');
    
    const invalidatedCheck = await multiTierStore.get('invalidate:test');
    console.log(`   ✓ Invalidated item: ${invalidatedCheck.ok && invalidatedCheck.value ? 'still exists' : 'removed'}`);

    // 3. Bulk operations and cleanup
    console.log('\n🔸 Bulk Operations & Cleanup:');
    
    // Add multiple items
    const bulkData = [
      { key: 'bulk:item:1', value: { id: 1, type: 'test' }},
      { key: 'bulk:item:2', value: { id: 2, type: 'test' }},
      { key: 'bulk:item:3', value: { id: 3, type: 'test' }},
      { key: 'bulk:item:4', value: { id: 4, type: 'test' }},
    ];
    
    await multiTierStore.mset(bulkData);
    console.log(`   ✓ Added ${bulkData.length} bulk items`);
    
    // Get all keys to see what we have
    const allKeys = await multiTierStore.keys();
    if (allKeys.ok) {
      const bulkKeys = allKeys.value.filter(key => key.includes('bulk:'));
      console.log(`   ✓ Found ${bulkKeys.length} bulk items in cache`);
      
      // Cleanup bulk items
      if (bulkKeys.length > 0) {
        await multiTierStore.mdel(bulkKeys);
        console.log(`   🧹 Cleaned up ${bulkKeys.length} bulk items`);
      }
    }

    // 4. Statistics and monitoring
    console.log('\n📊 Cache Statistics:');
    
    const l1Stats = await l1Cache.getStats();
    const l2Stats = await l2Cache.getStats();
    
    if (l1Stats.ok) {
      console.log('   L1 (Memory) Stats:');
      console.log(`     • Keys: ${l1Stats.value.keyCount}`);
      console.log(`     • Hit Ratio: ${(l1Stats.value.hitRatio * 100).toFixed(1)}%`);
      console.log(`     • Memory: ${(l1Stats.value.memoryUsageBytes / 1024).toFixed(1)} KB`);
    }
    
    if (l2Stats.ok) {
      console.log('   L2 (Redis) Stats:');
      console.log(`     • Keys: ${l2Stats.value.keyCount}`);
      console.log(`     • Hit Ratio: ${(l2Stats.value.hitRatio * 100).toFixed(1)}%`);
      console.log(`     • Memory: ${(l2Stats.value.memoryUsageBytes / 1024 / 1024).toFixed(2)} MB`);
    }

    await multiTierStore.close();
    await l1Cache.close();
    await l2Cache.close();
    
    console.log('\n✅ Cache lifecycle management completed');

  } catch (error) {
    console.error('\n❌ Cache lifecycle management failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all multi-tier examples
 */
async function runMultiTierExamples() {
  console.log('🚀 eGenomeAI Cache Library - Multi-Tier Cache Examples\n');
  console.log('This demo shows L1 (Memory) + L2 (Redis) multi-tier caching patterns.');
  
  try {
    // Check L2 availability first
    const l2Available = await checkL2Availability();
    if (!l2Available) {
      console.error('\n💥 L2 cache (Redis) is not available. Cannot continue.');
      console.log('\n🔄 Running in L1-only mode would defeat the purpose of this demo.');
      process.exit(1);
    }

    await basicMultiTierOperations();
    await cachePerformanceComparison();
    await multiTierWithCacheService();
    await cacheLifecycleManagement();
    
    console.log('\n🎉 All multi-tier examples completed successfully!');
    console.log('\n🚀 Key Benefits Demonstrated:');
    console.log('  ⚡ L1 cache provides sub-millisecond access times');
    console.log('  💾 L2 cache provides persistence across restarts');
    console.log('  📈 Automatic cache promotion improves hit ratios');
    console.log('  🔄 Write-through ensures data consistency');
    console.log('  📊 Independent TTL management per tier');
    
    console.log('\n🔗 Next steps:');
    console.log('  • Try advanced patterns: npm run advanced-patterns');
    console.log('  • Monitor statistics: npm run statistics');
    console.log('  • Run comprehensive demo: npm run demo');
    process.exit(1);
    
  } catch (error) {
    console.error('\n💥 Multi-tier examples failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMultiTierExamples();
}

export {
  runMultiTierExamples,
  checkL2Availability,
  basicMultiTierOperations,
  cachePerformanceComparison,
  multiTierWithCacheService,
  cacheLifecycleManagement,
};
