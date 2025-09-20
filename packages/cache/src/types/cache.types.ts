import type { IKeyValueStore } from '../interfaces/store.interface';

/**
 * Input configuration for cache operations
 */
export interface CacheItemInput<V> {
  /** The store to use for caching */
  store: IKeyValueStore<V>;
  /** The cache key */
  key: string;
  /** Function to fetch the value if not cached */
  fetcher: () => Promise<V>;
  /** Options for cache behavior */
  options?: CacheItemOptions;
}

/**
 * Options for cache item behavior
 */
export interface CacheItemOptions {
  /** Time-to-live for cached values in milliseconds */
  ttlMs?: number;
  /** Whether to refresh TTL on cache hit */
  refreshTtl?: boolean;
  /** Default value to return if both cache and fetcher fail */
  defaultValue?: unknown;
  /** Whether to store the value even if fetcher fails */
  storeOnError?: boolean;
  /** Maximum number of retry attempts for fetcher */
  maxRetries?: number;
  /** Delay between retries in milliseconds */
  retryDelayMs?: number;
  /** Tags for cache invalidation */
  tags?: string[];
}

/**
 * Result of a cache operation with metadata
 */
export interface CacheResult<V> {
  /** The cached or fetched value */
  value: V;
  /** Whether the value came from cache (true) or was freshly fetched (false) */
  fromCache: boolean;
  /** Metadata about the operation */
  metadata: CacheOperationMetadata;
}

/**
 * Metadata about a cache operation
 */
export interface CacheOperationMetadata {
  /** Cache hit/miss indicator */
  cacheHit: boolean;
  /** Time taken for the operation in milliseconds */
  operationTimeMs: number;
  /** Number of retry attempts made */
  retryCount: number;
  /** Timestamp when operation completed */
  timestamp: number;
  /** Tags associated with the cache entry */
  tags: string[];
}

/**
 * Store options for factory
 */
export interface StoreOptions {
  /** Type of store to create */
  type: string;
  /** Namespace for the store */
  namespace?: string;
  /** Memory store configuration */
  memoryConfig?: Record<string, unknown>;
  /** Redis store configuration */
  redisConfig?: Record<string, unknown>;
  /** Multi-tier configuration */
  multiTierConfig?: Record<string, unknown>;
}

/**
 * Multi-tier store configuration
 */
export interface MultiTierConfig {
  /** TTL for L1 cache in milliseconds */
  l1TtlMs?: number;
  /** TTL for L2 cache in milliseconds */
  l2TtlMs?: number;
  /** Whether to populate L1 when L2 is hit */
  populateL1OnL2Hit?: boolean;
  /** Whether to write to both tiers immediately */
  writeThrough?: boolean;
}
