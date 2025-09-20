#!/usr/bin/env node

/**
 * @file Basic Cache Patterns
 * This script demonstrates fundamental cache usage patterns using the eGenomeAI cache library.
 * Shows basic operations like set, get, batch operations, and TTL handling.
 */

import {
  createMemoryStore,
  createRedisStore,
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
  console.log(`📦 ${title}`);
  console.log(`${'='.repeat(60)}`);
}

/**
 * Memory Store Basic Operations
 */
async function memoryStoreBasics() {
  displayHeader('Memory Store - Basic Operations');
  
  try {
    // Create memory store with configuration
    const store = await createMemoryStore({
      maxItems: 100,
      defaultTtl: 60000, // 60 seconds
      enableStats: true,
      autoCleanup: true,
    });

    console.log('✅ Memory store created successfully');

    // 1. Basic set/get operations
    console.log('\n🔸 Basic Set/Get Operations:');
    
    await store.set('user:123', {
      id: 123,
      name: 'John Doe',
      email: 'john@example.com',
      role: 'user'
    });
    console.log('   ✓ Set user:123');

    const userResult = await store.get('user:123');
    if (userResult.ok && userResult.value) {
      console.log('   ✓ Retrieved user:123:', userResult.value.name);
    } else {
      console.log('   ❌ Failed to retrieve user:123');
    }

    // 2. TTL operations
    console.log('\n🔸 TTL Operations:');
    
    await store.set('session:abc123', { token: 'abc123', expires: Date.now() + 5000 }, {
      ttlMs: 5000 // 5 seconds
    });
    console.log('   ✓ Set session with 5s TTL');

    let sessionResult = await store.get('session:abc123');
    console.log('   ✓ Session exists:', sessionResult.ok && sessionResult.value !== undefined);

    // Wait for expiration
    console.log('   ⏳ Waiting 6 seconds for TTL expiration...');
    await sleep(6000);

    sessionResult = await store.get('session:abc123');
    console.log('   ✓ Session after TTL:', sessionResult.ok && sessionResult.value !== undefined);

    // 3. Batch operations
    console.log('\n🔸 Batch Operations:');
    
    const batchOperations = [
      { key: 'config:theme', value: 'dark' },
      { key: 'config:language', value: 'en' },
      { key: 'config:timezone', value: 'UTC' },
      { key: 'config:notifications', value: true },
    ];

    await store.mset(batchOperations);
    console.log('   ✓ Batch set 4 configuration items');

    const configKeys = ['config:theme', 'config:language', 'config:timezone'];
    const configResult = await store.mget(configKeys);
    
    if (configResult.ok) {
      console.log('   ✓ Batch retrieved configurations:');
      for (const [key, value] of configResult.value.entries()) {
        console.log(`     - ${key}: ${value}`);
      }
    }

    // 4. Key operations
    console.log('\n🔸 Key Operations:');
    
    const allKeys = await store.keys();
    if (allKeys.ok) {
      console.log(`   ✓ Total keys in store: ${allKeys.value.length}`);
      console.log('   ✓ Keys:', allKeys.value.slice(0, 5).join(', '), allKeys.value.length > 5 ? '...' : '');
    }

    // Check if key exists
    const existsResult = await store.has('user:123');
    console.log('   ✓ user:123 exists:', existsResult.ok ? existsResult.value : false);

    // Get store statistics
    const statsResult = await store.getStats();
    if (statsResult.ok) {
      console.log('\n📊 Store Statistics:');
      console.log(`   • Key Count: ${statsResult.value.keyCount}`);
      console.log(`   • Hit Ratio: ${(statsResult.value.hitRatio * 100).toFixed(1)}%`);
      console.log(`   • Memory Usage: ${(statsResult.value.memoryUsageBytes / 1024).toFixed(1)} KB`);
    }

    await store.close();
    console.log('\n✅ Memory store operations completed successfully');

  } catch (error) {
    console.error('\n❌ Memory store operations failed:', error.message);
    throw error;
  }
}

/**
 * Enhanced operations and error handling
 */
async function enhancedOperations() {
  displayHeader('Enhanced Operations & Error Handling');
  
  try {
    const store = await createMemoryStore({
      maxItems: 50,
      defaultTtl: 30000, // 30 seconds
      enableStats: true,
    });

    console.log('✅ Enhanced memory store created');

    // 1. Conditional operations
    console.log('\n🔸 Conditional Operations:');
    
    const key = 'counter:views';
    
    // Set only if not exists
    await store.set(key, 1, { overwrite: false });
    console.log('   ✓ Set counter (only if not exists)');
    
    // Try to set again (should not overwrite)
    await store.set(key, 100, { overwrite: false });
    const counterResult = await store.get(key);
    console.log(`   ✓ Counter value: ${counterResult.ok ? counterResult.value : 'N/A'} (should be 1)`);

    // Force overwrite
    await store.set(key, 42, { overwrite: true });
    const updatedResult = await store.get(key);
    console.log(`   ✓ Updated counter: ${updatedResult.ok ? updatedResult.value : 'N/A'} (should be 42)`);

    // 2. Default values
    console.log('\n🔸 Default Values:');
    
    const missingResult = await store.get('non:existent:key', { defaultValue: 'fallback' });
    console.log(`   ✓ Missing key with default: "${missingResult.ok ? missingResult.value : 'error'}"`);

    // 3. Tags and metadata
    console.log('\n🔸 Tags and Metadata:');
    
    await store.set('product:1', { id: 1, name: 'Laptop', price: 999 }, {
      tags: ['products', 'electronics', 'computers'],
      metadata: { category: 'tech', supplier: 'TechCorp' }
    });
    console.log('   ✓ Set product with tags and metadata');

    // 4. Error handling examples
    console.log('\n🔸 Error Handling:');
    
    // Simulate connection issue (this won't actually fail with memory store)
    const pingResult = await store.ping();
    console.log('   ✓ Store ping:', pingResult.ok ? 'healthy' : 'unhealthy');

    await store.close();
    console.log('\n✅ Enhanced operations completed successfully');

  } catch (error) {
    console.error('\n❌ Enhanced operations failed:', error.message);
    throw error;
  }
}

/**
 * Cache Item Service Examples
 */
async function cacheItemServiceExamples() {
  displayHeader('Cache Item Service - High-Level Operations');
  
  try {
    const store = await createMemoryStore({
      maxItems: 100,
      defaultTtl: 60000,
      enableStats: true,
    });

    console.log('✅ Store created for cache item service');

    // 1. Simple cache with fetcher
    console.log('\n🔸 Cache with Fetcher Function:');
    
    const apiResult = await cacheItem({
      store,
      key: 'api:weather:london',
      fetcher: async () => {
        console.log('   📡 Simulating API call...');
        await sleep(100); // Simulate network delay
        return {
          city: 'London',
          temperature: 18,
          condition: 'Cloudy',
          timestamp: new Date().toISOString(),
        };
      },
      options: {
        ttlMs: 300000, // 5 minutes
        maxRetries: 3,
        retryDelayMs: 1000,
        tags: ['weather', 'api'],
      },
    });

    if (apiResult.ok) {
      console.log('   ✓ Weather data cached:', {
        city: apiResult.value.value.city,
        temp: apiResult.value.value.temperature,
        fromCache: apiResult.value.fromCache,
        operationTime: `${apiResult.value.metadata.operationTimeMs}ms`,
      });
    }

    // 2. Second call should hit cache
    console.log('\n🔸 Cache Hit Example:');
    
    const cachedResult = await cacheItem({
      store,
      key: 'api:weather:london',
      fetcher: async () => {
        console.log('   📡 This should not be called (cache hit)');
        return { shouldNotSeeThis: true };
      },
    });

    if (cachedResult.ok) {
      console.log('   ✓ Second call result:', {
        city: cachedResult.value.value.city,
        fromCache: cachedResult.value.fromCache,
        operationTime: `${cachedResult.value.metadata.operationTimeMs}ms`,
      });
    }

    // 3. Error handling in fetcher
    console.log('\n🔸 Fetcher Error Handling:');
    
    const errorResult = await cacheItem({
      store,
      key: 'api:failing:endpoint',
      fetcher: async () => {
        throw new Error('API endpoint is down');
      },
      options: {
        maxRetries: 2,
        retryDelayMs: 500,
      },
    });

    console.log('   ✓ Error result:', errorResult.ok ? 'unexpected success' : 'handled gracefully');

    await store.close();
    console.log('\n✅ Cache item service examples completed');

  } catch (error) {
    console.error('\n❌ Cache item service examples failed:', error.message);
    throw error;
  }
}

/**
 * Main function to run all basic pattern examples
 */
async function runBasicPatterns() {
  console.log('🚀 eGenomeAI Cache Library - Basic Patterns Examples\n');
  console.log('This demo shows fundamental cache operations and patterns.');
  
  try {
    await memoryStoreBasics();
    await enhancedOperations();
    await cacheItemServiceExamples();
    
    console.log('\n🎉 All basic patterns completed successfully!');
    console.log('\n🚀 Next steps:');
    console.log('  • Try Redis store: npm run redis-store');
    console.log('  • Explore multi-tier caching: npm run multi-tier');
    console.log('  • Run full demo: npm run demo');
    process.exit(1);

  } catch (error) {
    console.error('\n💥 Basic patterns demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runBasicPatterns();
}

export {
  runBasicPatterns,
  memoryStoreBasics,
  enhancedOperations,
  cacheItemServiceExamples,
};
