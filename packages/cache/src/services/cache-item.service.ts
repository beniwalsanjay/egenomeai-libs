import 'reflect-metadata';
import { injectable, inject } from 'inversify';

/**
 * Cache service interface for high-level cache operations
 */
export interface ICacheService {
  cacheItem<V>(input: CacheItemInput<V>): Promise<Result<CacheResult<V>, CacheError>>;
  simpleCacheItem<V>(input: CacheItemInput<V>): Promise<Result<V, CacheError>>;
  cacheMultipleItems<V>(inputs: CacheItemInput<V>[]): Promise<Result<Map<string, CacheResult<V>>, CacheError>>;
  cacheWithInvalidation<V>(
    input: CacheItemInput<V> & { invalidateAfterMs: number }
  ): Promise<Result<V, CacheError>>;
}
import type { CacheItemInput, CacheResult } from '../types/cache.types';
import type { SetOptions } from '../types/store.types';
import { Ok, Err, safeAsync, type Result } from '../core/result';
import { createCacheError, CacheErrorCode, type CacheError } from '../core/errors';
import type { Logger, ConfigManager } from '../core/config';
import { CONFIG_TYPES } from '../inversify/types/config.types';
import { DEFAULT_MAX_RETRIES, DEFAULT_RETRY_DELAY_MS } from '../constants/cache.constants';

/**
 * High-level cache service for common caching patterns
 */
@injectable()
export class CacheItemService implements ICacheService {
  private readonly logger: Logger;
  private readonly config: ConfigManager;

  constructor(
    @inject(CONFIG_TYPES.Logger) logger: Logger,
    @inject(CONFIG_TYPES.ConfigManager) config: ConfigManager
  ) {
    this.logger = logger;
    this.config = config;
  }

  /**
   * Cache an item with retry logic, TTL, and metadata tracking
   */
  public async cacheItem<V>(input: CacheItemInput<V>): Promise<Result<CacheResult<V>, CacheError>> {
    const startTime = Date.now();
    const { store, key, fetcher, options = {} } = input;
    const {
      ttlMs,
      maxRetries = DEFAULT_MAX_RETRIES,
      retryDelayMs = DEFAULT_RETRY_DELAY_MS,
      defaultValue,
      tags = [],
    } = options;

    let retryCount = 0;

    try {
      // Try to get from cache first
      const cacheResult = await store.get(key);
      if (cacheResult.ok && cacheResult.value !== undefined) {
        const operationTime = Date.now() - startTime;
        this.logger.debug('Cache hit', { key, operationTime });

        return Ok({
          value: cacheResult.value,
          fromCache: true,
          metadata: {
            cacheHit: true,
            operationTimeMs: operationTime,
            retryCount: 0,
            timestamp: Date.now(),
            tags,
          },
        });
      }

      // Cache miss - fetch from source with retries
      while (retryCount <= maxRetries) {
        const fetchResult = await safeAsync(fetcher);
        
        if (fetchResult.ok) {
          // Successfully fetched - store in cache
          const setOptions: SetOptions = {
            ttlMs,
            tags,
          };

          const storeResult = await store.set(key, fetchResult.value, setOptions);
          if (!storeResult.ok) {
            this.logger.warn('Failed to store in cache', { 
              key, 
              error: storeResult.error.message,
              retryCount,
              storeError: storeResult.error
            });
            // Continue execution - cache storage failure shouldn't fail the request
          }

          const operationTime = Date.now() - startTime;
          this.logger.debug('Cache miss - value fetched and cached', { 
            key, 
            retryCount, 
            operationTime 
          });

          return Ok({
            value: fetchResult.value,
            fromCache: false,
            metadata: {
              cacheHit: false,
              operationTimeMs: operationTime,
              retryCount,
              timestamp: Date.now(),
              tags,
            },
          });
        }

        // Fetch failed
        retryCount++;
        this.logger.warn('Fetch attempt failed', { 
          key, 
          attempt: retryCount, 
          maxRetries, 
          error: fetchResult.error.message 
        });

        if (retryCount <= maxRetries) {
          await new Promise(resolve => setTimeout(resolve, retryDelayMs));
        }
      }

      // All retries exhausted
      if (defaultValue !== undefined) {
        this.logger.info('Using default value after fetch failures', { key, retryCount });
        return Ok({
          value: defaultValue as V,
          fromCache: false,
          metadata: {
            cacheHit: false,
            operationTimeMs: Date.now() - startTime,
            retryCount,
            timestamp: Date.now(),
            tags,
          },
        });
      }

      return Err(
        createCacheError(
          `Failed to fetch value for key "${key}" after ${retryCount} attempts`,
          CacheErrorCode.FETCH_FAILED
        )
      );

    } catch (error) {
      this.logger.error('Unexpected error in cacheItem', {
        key,
        error: error instanceof Error ? error.message : String(error),
        retryCount,
      });

      return Err(
        createCacheError(
          `Unexpected error in cacheItem for key "${key}": ${error}`,
          CacheErrorCode.UNKNOWN_ERROR
        )
      );
    }
  }

  /**
   * Simple cache operation without advanced features
   */
  public async simpleCacheItem<V>(input: CacheItemInput<V>): Promise<Result<V, CacheError>> {
    const result = await this.cacheItem(input);
    if (result.ok) {
      return Ok(result.value.value);
    }
    return Err(result.error);
  }

  /**
   * Cache multiple items in parallel
   */
  public async cacheMultipleItems<V>(
    inputs: CacheItemInput<V>[]
  ): Promise<Result<Map<string, CacheResult<V>>, CacheError>> {
    const results: Map<string, CacheResult<V>> = new Map();
    const errors: Array<{ key: string; error: CacheError }> = [];

    // Process all cache operations in parallel
    const promises: Array<Promise<void>> = inputs.map(async (input: CacheItemInput<V>) => {
      const result: Result<CacheResult<V>, CacheError> = await this.cacheItem(input);
      if (result.ok) {
        results.set(input.key, result.value);
      } else {
        errors.push({ key: input.key, error: result.error });
      }
    });

    await Promise.all(promises);

    if (errors.length > 0) {
      return Err(
        createCacheError(
          `Failed to cache ${errors.length} out of ${inputs.length} items`,
          CacheErrorCode.FETCH_FAILED
        )
      );
    }

    return Ok(results);
  }

  /**
   * Cache with automatic invalidation after a set time
   */
  public async cacheWithInvalidation<V>(
    input: CacheItemInput<V> & { invalidateAfterMs: number }
  ): Promise<Result<V, CacheError>> {
    const { invalidateAfterMs, ...cacheInput } = input;

    // Check if we need to invalidate
    const metadataResult = await input.store.getWithMetadata(input.key);

    if (metadataResult.ok && metadataResult.value) {
      const age = Date.now() - metadataResult.value.metadata.createdAt;
      if (age > invalidateAfterMs) {
        // Invalidate by deleting the key
        await input.store.delete(input.key);
      }
    }

    const result = await this.simpleCacheItem(cacheInput);
    return result;
  }
}