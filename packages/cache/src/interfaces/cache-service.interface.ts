import type { Result } from '../core/result';
import type { CacheError } from '../core/errors';
import type { CacheItemInput, CacheResult } from '../types/cache.types';

/**
 * Cache service interface for high-level cache operations
 */
export interface ICacheService {
  /**
   * Cache an item with retry logic and metadata
   */
  cacheItem<V>(input: CacheItemInput<V>): Promise<Result<CacheResult<V>, CacheError>>;

  /**
   * Simple cache operation without advanced features
   */
  simpleCacheItem<V>(input: CacheItemInput<V>): Promise<Result<V, CacheError>>;

  /**
   * Cache multiple items in parallel
   */
  cacheMultipleItems<V>(inputs: CacheItemInput<V>[]): Promise<Result<Map<string, CacheResult<V>>, CacheError>>;

  /**
   * Cache with invalidation support
   */
  cacheWithInvalidation<V>(
    input: CacheItemInput<V> & { invalidateAfterMs: number }
  ): Promise<Result<V, CacheError>>;
}