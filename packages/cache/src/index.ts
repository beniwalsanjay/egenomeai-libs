/**
 * @file Enterprise Cache Package for eGenome AI
 * Clean, modular, and scalable cache solution
 */

// Core types and interfaces
export type {
  IKeyValueStore,
  IEvictableStore,
  ITransactionalStore,
  IObservableStore,
} from './interfaces/store.interface';

export type {
  ICacheService,
} from './services/cache-item.service';

export type {
  IStoreFactory,
} from './services/store-factory';

export type {
  SetOptions,
  GetOptions,
  ValueMetadata,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
  StoreEvent,
} from './types/store.types';

export type {
  CacheItemInput,
  CacheItemOptions,
  CacheResult,
  CacheOperationMetadata,
  StoreOptions,
  MultiTierConfig,
} from './types/cache.types';

// Enums and constants
export { StoreType, EvictionPolicy } from './enums/store.enums';
export {
  DEFAULT_TTL_MS,
  DEFAULT_MAX_ITEMS,
  DEFAULT_MAX_MEMORY_BYTES,
  DEFAULT_CLEANUP_INTERVAL_MS,
  DEFAULT_REDIS_PORT,
  DEFAULT_REDIS_HOST,
  DEFAULT_REDIS_KEY_PREFIX,
  DEFAULT_L1_TTL_MS,
  DEFAULT_L2_TTL_MS,
  DEFAULT_MAX_RETRIES,
  DEFAULT_RETRY_DELAY_MS,
} from './constants/cache.constants';

// Result pattern
export type { Result } from './core/result';
export { Ok, Err, ResultUtils } from './core/result';

// Error hierarchy
export type { EGenomeError, CacheError, StoreError } from './core/errors';
export {
  CacheErrorCode,
  StoreErrorCode,
  createCacheError,
  createStoreError,
  isCacheError,
  isStoreError,
} from './core/errors';

// Configuration
export type {
  EGenomeCacheConfig,
  MemoryStoreConfig,
  RedisStoreConfig,
  Logger,
} from './core/config';
export {
  ConfigManager,
  ConsoleLogger,
  NoOpLogger,
  getGlobalConfig,
  createConfig,
} from './core/config';

// Store implementations
export { InMemoryStore } from './stores/in-memory-store';
export { EnhancedMemoryStore } from './stores/enhanced-memory-store';
export { EnhancedRedisStore } from './stores/enhanced-redis-store';
export { MultiTierStore } from './stores/multi-tier-store';
export { NamespacedStore } from './decorators/namespaced-store';

// Services
export { StoreFactory } from './services/store-factory';
export { CacheItemService } from './services/cache-item.service';

// Dependency injection
export * from './inversify';

// Convenience functions
import { container } from './inversify/ioc';
import { FACTORY_TYPES, CACHE_TYPES } from './inversify/types';
import type { IStoreFactory } from './services/store-factory';
import type { ICacheService } from './services/cache-item.service';
import type { IKeyValueStore } from './interfaces/store.interface';
import type { MemoryStoreConfig, RedisStoreConfig } from './core/config';
import { StoreType } from './enums/store.enums';

/**
 * Get the global store factory instance from DI container
 */
export function getStoreFactory(): IStoreFactory {
  return container.get<IStoreFactory>(FACTORY_TYPES.IStoreFactory);
}

/**
 * Get the global cache service instance from DI container
 */
export function getCacheService(): ICacheService {
  return container.get<ICacheService>(CACHE_TYPES.ICacheService);
}

/**
 * Create an enhanced memory store
 */
export async function createMemoryStore<V = unknown>(
  config?: Partial<MemoryStoreConfig>
): Promise<IKeyValueStore<V>> {
  const factory = getStoreFactory();
  return factory.createStore<V>({
    type: StoreType.ENHANCED_MEMORY,
    memoryConfig: config,
  });
}

/**
 * Create a Redis store
 */
export async function createRedisStore<V = unknown>(
  config?: Partial<RedisStoreConfig>
): Promise<IKeyValueStore<V>> {
  const factory = getStoreFactory();
  return factory.createStore<V>({
    type: StoreType.REDIS,
    redisConfig: config,
  });
}

/**
 * Create a production-ready store
 */
export async function createProductionStore<V = unknown>(
  namespace?: string
): Promise<IKeyValueStore<V>> {
  const factory = getStoreFactory();
  return factory.createProductionStore<V>(namespace);
}

/**
 * Create a store from URL configuration
 */
export async function createStoreFromUrl<V = unknown>(
  url: string,
  namespace?: string
): Promise<IKeyValueStore<V>> {
  const factory = getStoreFactory();
  return factory.createStoreFromUrl<V>(url, namespace);
}

// High-level cache operations
const cacheService = getCacheService();

/**
 * Cache an item with retry logic and metadata
 */
export const cacheItem = cacheService.cacheItem.bind(cacheService);

/**
 * Simple cache operation
 */
export const simpleCacheItem = cacheService.simpleCacheItem.bind(cacheService);

/**
 * Cache multiple items in parallel
 */
export const cacheMultipleItems = cacheService.cacheMultipleItems.bind(cacheService);

/**
 * Cache with invalidation support
 */
export const cacheWithInvalidation = cacheService.cacheWithInvalidation.bind(cacheService);
