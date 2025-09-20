/**
 * Cache Package Demo
 * Demonstrates clean, simple usage patterns
 */

import {
  createMemoryStore,
  createProductionStore,
  cacheItem,
  simpleCacheItem,
  container,
  SERVICE_TYPES,
  type IStoreFactory,
  type ICacheService,
  StoreType,
} from './index';

/**
 * Basic cache operations demo
 */
export async function basicCacheDemo(): Promise<{ setStatus: string; userData: unknown; stats: unknown }> {
  // Create a memory store
  const store = await createMemoryStore({
    maxItems: 100,
    defaultTtl: 60000, // 1 minute
    enableStats: true,
  });

  // Basic operations
  const setResult = await store.set('user:123', { name: 'John Doe', age: 30 });
  const setStatus = setResult.ok ? 'Success' : 'Failed';

  const getResult = await store.get('user:123');
  const userData = getResult.ok ? getResult.value : null;

  // Cache statistics
  const statsResult = await store.getStats();
  const stats = statsResult.ok ? {
    keyCount: statsResult.value.keyCount,
    hits: statsResult.value.hits,
    misses: statsResult.value.misses,
  } : null;

  await store.close();
  
  // Return results for testing/validation
  return { setStatus, userData, stats };
}

/**
 * High-level cache operations demo
 */
export async function highLevelCacheDemo(): Promise<{ fetchCount: number; userData: unknown; secondCallData: unknown }> {
  const store = await createMemoryStore({ maxItems: 50 });

  // Cache with fetcher function
  let fetchCount = 0;
  const userResult = await cacheItem({
    store,
    key: 'user:456',
    fetcher: async () => {
      fetchCount++;
      await new Promise(resolve => setTimeout(resolve, 100)); // Simulate API call
      return { id: 456, name: 'Jane Smith', email: 'jane@example.com' };
    },
    options: {
      ttlMs: 300000, // 5 minutes
      tags: ['users'],
      maxRetries: 2,
    },
  });

  const userData = userResult.ok ? userResult.value.value : null;
  const _fromCache = userResult.ok ? userResult.value.fromCache : false;

  // Second call should hit cache
  const userResult2 = await simpleCacheItem({
    store,
    key: 'user:456',
    fetcher: async () => {
      fetchCount++;
      return { id: 456, name: 'Should not be called' };
    },
  });

  const secondCallData = userResult2.ok ? userResult2.value : null;

  await store.close();
  
  return { fetchCount, userData, secondCallData };
}

/**
 * Dependency injection demo
 */
export async function dependencyInjectionDemo(): Promise<{ productData: unknown; operationTime: number }> {
  // Get services from DI container
  const storeFactory = container.get<IStoreFactory>(SERVICE_TYPES.IStoreFactory);
  const cacheService = container.get<ICacheService>(SERVICE_TYPES.ICacheService);

  // Create store using factory
  const store = await storeFactory.createStore({
    type: StoreType.ENHANCED_MEMORY,
    memoryConfig: {
      maxItems: 200,
      defaultTtl: 120000, // 2 minutes
    },
  });

  // Use cache service
  const productResult = await cacheService.cacheItem({
    store,
    key: 'product:789',
    fetcher: async () => ({
      id: 789,
      name: 'Enterprise Cache',
      category: 'Software',
      price: 99.99,
    }),
    options: {
      ttlMs: 600000, // 10 minutes
      tags: ['products', 'catalog'],
    },
  });

  const productData = productResult.ok ? productResult.value.value : null;
  const operationTime = productResult.ok ? productResult.value.metadata.operationTimeMs : 0;

  await store.close();
  
  return { productData, operationTime };
}

/**
 * Production setup demo
 */
export async function productionSetupDemo(): Promise<{ success: boolean; configData: unknown; error?: string }> {
  try {
    // Create production store (fallback to memory if Redis unavailable)
    const prodStore = await createProductionStore('api-cache');

    // Test basic operations
    await prodStore.set('config:settings', { theme: 'dark', lang: 'en' });
    const configResult = await prodStore.get('config:settings');
    
    const configData = configResult.ok ? configResult.value : null;

    await prodStore.close();
    
    return { success: true, configData };
  } catch (error) {
    return { 
      success: false, 
      configData: null, 
      error: error instanceof Error ? error.message : String(error) 
    };
  }
}

/**
 * Run all demos
 */
export async function runAllDemos(): Promise<{ success: boolean; results: Record<string, unknown>; error?: string }> {
  try {
    const basicResults = await basicCacheDemo();
    const highLevelResults = await highLevelCacheDemo();
    const diResults = await dependencyInjectionDemo();
    const productionResults = await productionSetupDemo();

    return {
      success: true,
      results: {
        basic: basicResults,
        highLevel: highLevelResults,
        dependencyInjection: diResults,
        production: productionResults,
      },
    };
  } catch (error) {
    return {
      success: false,
      results: {},
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

// Run if executed directly
if (require.main === module) {
  runAllDemos().catch((error: unknown) => {
    process.stderr.write(`Demo execution failed: ${error}\n`);
    process.exit(1);
  });
}
