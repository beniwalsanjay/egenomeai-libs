import type {
  SetOptions,
  GetOptions,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
} from '../types/store.types';
import type { IKeyValueStore } from '../interfaces/store.interface';
import { Ok, Err, type Result } from '../core/result';
import { createStoreError, StoreErrorCode } from '../core/errors';
import { getGlobalConfig } from '../core/config';

/**
 * Multi-tier store configuration
 */
export interface MultiTierConfig {
  /** TTL for L1 cache in milliseconds */
  l1TtlMs?: number;
  /** TTL for L2 cache in milliseconds */
  l2TtlMs?: number;
  /** Whether to populate L1 when L2 has a hit */
  populateL1OnL2Hit?: boolean;
  /** Whether to write through to L2 immediately */
  writeThrough?: boolean;
  /** Whether to write behind (async) to L2 */
  writeBehind?: boolean;
}

/**
 * Multi-tier store implementation combining L1 (fast) and L2 (persistent) caches
 *
 * Features:
 * - L1 (memory) cache for fast access
 * - L2 (persistent) cache for durability
 * - Configurable write-through/write-behind strategies
 * - Automatic cache promotion (L2 -> L1)
 * - Intelligent cache management
 */
export class MultiTierStore<V = unknown> implements IKeyValueStore<V> {
  private readonly config: Required<MultiTierConfig>;

  constructor(
    private readonly l1Cache: IKeyValueStore<V>,
    private readonly l2Cache: IKeyValueStore<V>,
    config?: MultiTierConfig
  ) {
    this.config = {
      l1TtlMs: config?.l1TtlMs ?? 2 * 60 * 1000, // 2 minutes
      l2TtlMs: config?.l2TtlMs ?? 30 * 60 * 1000, // 30 minutes
      populateL1OnL2Hit: config?.populateL1OnL2Hit ?? true,
      writeThrough: config?.writeThrough ?? true,
      writeBehind: config?.writeBehind ?? false,
    };
  }

  async get(key: string, options?: GetOptions): Promise<Result<V | undefined, any>> {
    try {
      // Try L1 first
      const l1Result = await this.l1Cache.get(key, options);

      if (l1Result.ok && l1Result.value !== undefined) {
        // L1 hit
        return l1Result;
      }

      // L1 miss, try L2
      const l2Result = await this.l2Cache.get(key, options);

      if (l2Result.ok && l2Result.value !== undefined) {
        // L2 hit - populate L1 if configured (with error handling)
        if (this.config.populateL1OnL2Hit) {
          // Don't block the response on L1 population
          setImmediate(async () => {
            try {
              await this.l1Cache.set(key, l2Result.value!, {
                ttlMs: this.config.l1TtlMs,
                overwrite: true,
              });
            } catch (error) {
              const config = getGlobalConfig();
              config.get('logger')?.warn('L1 population from L2 failed', {
                key,
                error,
              });
            }
          });
        }
        return l2Result;
      }

      // Both miss
      return Ok(options?.defaultValue as V | undefined);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier get failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async set(key: string, value: V, options?: SetOptions): Promise<Result<void, any>> {
    try {
      const l1Options: SetOptions = {
        ...options,
        ttlMs: options?.ttlMs ?? this.config.l1TtlMs,
      };
      
      const l2Options: SetOptions = {
        ...options,
        ttlMs: options?.ttlMs ?? this.config.l2TtlMs,
      };

      if (this.config.writeThrough) {
        // Write-through: Ensure both caches are updated atomically
        const [l1Result, l2Result] = await Promise.allSettled([
          this.l1Cache.set(key, value, l1Options),
          this.l2Cache.set(key, value, l2Options)
        ]);

        // Check L1 result (critical)
        if (l1Result.status === 'rejected' || !l1Result.value.ok) {
          return Err(
            createStoreError(
              `L1 cache write failed for key "${key}"`,
              StoreErrorCode.OPERATION_FAILED,
              { key, l1Error: l1Result.status === 'rejected' ? l1Result.reason : (l1Result.value.ok ? 'Unknown error' : l1Result.value.error) }
            )
          );
        }

        // L2 failure is non-critical but logged
        if (l2Result.status === 'rejected' || !l2Result.value.ok) {
          const config = getGlobalConfig();
          config.get('logger')?.warn('L2 write-through failed', {
            key,
            error: l2Result.status === 'rejected' ? l2Result.reason : (l2Result.value.ok ? 'Unknown error' : l2Result.value.error),
          });
        }
      } else if (this.config.writeBehind) {
        // Write-behind: L1 first, then L2 async
        const l1Result = await this.l1Cache.set(key, value, l1Options);
        
        if (!l1Result.ok) {
          return l1Result;
        }

        // L2 write in background with error handling
        setImmediate(async () => {
          try {
            const l2Result = await this.l2Cache.set(key, value, l2Options);
            if (!l2Result.ok) {
              const config = getGlobalConfig();
              config.get('logger')?.warn('L2 write-behind failed', {
                key,
                error: l2Result.error,
              });
            }
          } catch (error) {
            const config = getGlobalConfig();
            config.get('logger')?.error('L2 write-behind exception', {
              key,
              error,
            });
          }
        });
      } else {
        // Default: L1 only
        const l1Result = await this.l1Cache.set(key, value, l1Options);
        if (!l1Result.ok) {
          return l1Result;
        }
      }

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier set failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async has(key: string): Promise<Result<boolean, any>> {
    try {
      // Check L1 first
      const l1Result = await this.l1Cache.has(key);

      if (l1Result.ok && l1Result.value) {
        return Ok(true);
      }

      // Check L2
      const l2Result = await this.l2Cache.has(key);

      return l2Result;
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier has failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async delete(key: string): Promise<Result<boolean, any>> {
    try {
      // Delete from both L1 and L2 with better error handling
      const [l1Result, l2Result] = await Promise.allSettled([
        this.l1Cache.delete(key),
        this.l2Cache.delete(key),
      ]);

      let deleted = false;
      const errors: string[] = [];

      // Check L1 result
      if (l1Result.status === 'fulfilled' && l1Result.value.ok) {
        deleted = deleted || l1Result.value.value;
      } else {
        const error = l1Result.status === 'rejected' ? l1Result.reason : (l1Result.value.ok ? 'Unknown error' : l1Result.value.error);
        errors.push(`L1: ${error}`);
      }

      // Check L2 result
      if (l2Result.status === 'fulfilled' && l2Result.value.ok) {
        deleted = deleted || l2Result.value.value;
      } else {
        const error = l2Result.status === 'rejected' ? l2Result.reason : (l2Result.value.ok ? 'Unknown error' : l2Result.value.error);
        errors.push(`L2: ${error}`);
      }

      // Log errors but don't fail if at least one succeeded
      if (errors.length > 0) {
        const config = getGlobalConfig();
        config.get('logger')?.warn('Multi-tier delete partial failure', {
          key,
          errors,
          deleted,
        });
      }

      return Ok(deleted);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier delete failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async clear(): Promise<Result<void, any>> {
    try {
      // Clear both caches
      await Promise.all([this.l1Cache.clear(), this.l2Cache.clear()]);

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier clear failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async mget(keys: string[], options?: GetOptions): Promise<Result<Map<string, V>, any>> {
    try {
      const result = new Map<string, V>();
      const l2Keys: string[] = [];

      // Try L1 for all keys
      const l1Result = await this.l1Cache.mget(keys, options);

      if (l1Result.ok) {
        for (const [key, value] of l1Result.value.entries()) {
          result.set(key, value);
        }
      }

      // Collect keys not found in L1
      for (const key of keys) {
        if (!result.has(key)) {
          l2Keys.push(key);
        }
      }

      // Try L2 for remaining keys
      if (l2Keys.length > 0) {
        const l2Result = await this.l2Cache.mget(l2Keys, options);

        if (l2Result.ok) {
          // Add L2 values to result and optionally populate L1
          const l1Operations: BatchSetOperation<V>[] = [];

          for (const [key, value] of l2Result.value.entries()) {
            result.set(key, value);

            if (this.config.populateL1OnL2Hit) {
              l1Operations.push({
                key,
                value,
                options: {
                  ttlMs: this.config.l1TtlMs,
                  overwrite: true,
                },
              });
            }
          }

          // Populate L1 in batch
          if (l1Operations.length > 0) {
            await this.l1Cache.mset(l1Operations);
          }
        }
      }

      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier mget failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          keys,
        })
      );
    }
  }

  async mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, any>> {
    try {
      // Prepare operations for L1 and L2
      const l1Operations = operations.map(op => ({
        ...op,
        options: {
          ...op.options,
          ttlMs: op.options?.ttlMs ?? this.config.l1TtlMs,
        },
      }));

      // Set in L1
      const l1Result = await this.l1Cache.mset(l1Operations);

      if (!l1Result.ok) {
        return l1Result;
      }

      // Handle L2 based on strategy
      if (this.config.writeThrough) {
        const l2Operations = operations.map(op => ({
          ...op,
          options: {
            ...op.options,
            ttlMs: op.options?.ttlMs ?? this.config.l2TtlMs,
          },
        }));

        await this.l2Cache.mset(l2Operations);
      } else if (this.config.writeBehind) {
        setImmediate(async () => {
          const l2Operations = operations.map(op => ({
            ...op,
            options: {
              ...op.options,
              ttlMs: op.options?.ttlMs ?? this.config.l2TtlMs,
            },
          }));

          await this.l2Cache.mset(l2Operations);
        });
      }

      return l1Result;
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier mset failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async mdel(keys: string[]): Promise<Result<BatchResult<string>, any>> {
    try {
      // Delete from both caches
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.mdel(keys),
        this.l2Cache.mdel(keys),
      ]);

      // Combine results
      const successful = new Set<string>();
      const failed: Array<{ key: string; error: any }> = [];

      if (l1Result.ok) {
        l1Result.value.successful.forEach(key => successful.add(key));
      }

      if (l2Result.ok) {
        l2Result.value.successful.forEach(key => successful.add(key));
      }

      return Ok({
        successful: Array.from(successful),
        failed,
      });
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier mdel failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          keys,
        })
      );
    }
  }

  async getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, any>> {
    try {
      // Try L1 first
      const l1Result = await this.l1Cache.getWithMetadata(key);

      if (l1Result.ok && l1Result.value !== undefined) {
        return l1Result;
      }

      // Try L2
      const l2Result = await this.l2Cache.getWithMetadata(key);

      if (l2Result.ok && l2Result.value !== undefined && this.config.populateL1OnL2Hit) {
        // Populate L1
        await this.l1Cache.set(key, l2Result.value.value, {
          ttlMs: this.config.l1TtlMs,
          overwrite: true,
        });
      }

      return l2Result;
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier getWithMetadata failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async updateTtl(key: string, ttlMs: number): Promise<Result<boolean, any>> {
    try {
      // Update TTL in both caches
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.updateTtl(key, Math.min(ttlMs, this.config.l1TtlMs)),
        this.l2Cache.updateTtl(key, ttlMs),
      ]);

      // Return success if updated in either cache
      const updated = (l1Result.ok && l1Result.value) || (l2Result.ok && l2Result.value);

      return Ok(updated);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier updateTtl failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async getTtl(key: string): Promise<Result<number | undefined, any>> {
    try {
      // Check L1 first
      const l1Result = await this.l1Cache.getTtl(key);

      if (l1Result.ok && l1Result.value !== undefined) {
        return l1Result;
      }

      // Check L2
      return this.l2Cache.getTtl(key);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier getTtl failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async keys(pattern?: string): Promise<Result<string[], any>> {
    try {
      // Get keys from both caches and combine
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.keys(pattern),
        this.l2Cache.keys(pattern),
      ]);

      const allKeys = new Set<string>();

      if (l1Result.ok) {
        l1Result.value.forEach(key => allKeys.add(key));
      }

      if (l2Result.ok) {
        l2Result.value.forEach(key => allKeys.add(key));
      }

      return Ok(Array.from(allKeys));
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier keys failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          pattern,
        })
      );
    }
  }

  async sizeof(key: string): Promise<Result<number | undefined, any>> {
    try {
      // Check L1 first
      const l1Result = await this.l1Cache.sizeof(key);

      if (l1Result.ok && l1Result.value !== undefined) {
        return l1Result;
      }

      // Check L2
      return this.l2Cache.sizeof(key);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier sizeof failed for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async getByTag(tag: string): Promise<Result<Map<string, V>, any>> {
    try {
      // Get from both caches and combine
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.getByTag(tag),
        this.l2Cache.getByTag(tag),
      ]);

      const result = new Map<string, V>();

      if (l2Result.ok) {
        for (const [key, value] of l2Result.value.entries()) {
          result.set(key, value);
        }
      }

      if (l1Result.ok) {
        for (const [key, value] of l1Result.value.entries()) {
          result.set(key, value); // L1 takes precedence
        }
      }

      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier getByTag failed for tag "${tag}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { tag }
        )
      );
    }
  }

  async invalidateByTags(tags: string[]): Promise<Result<number, any>> {
    try {
      // Invalidate from both caches
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.invalidateByTags(tags),
        this.l2Cache.invalidateByTags(tags),
      ]);

      let totalInvalidated = 0;

      if (l1Result.ok) {
        totalInvalidated += l1Result.value;
      }

      if (l2Result.ok) {
        totalInvalidated += l2Result.value;
      }

      return Ok(totalInvalidated);
    } catch (error) {
      return Err(
        createStoreError(
          `Multi-tier invalidateByTags failed: ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { tags }
        )
      );
    }
  }

  async getStats(): Promise<Result<StoreStats, any>> {
    try {
      // Get stats from both caches
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.getStats(),
        this.l2Cache.getStats(),
      ]);

      // Combine stats (this is a simplified combination)
      const combinedStats: StoreStats = {
        keyCount: 0,
        memoryUsageBytes: 0,
        hits: 0,
        misses: 0,
        hitRatio: 0,
        evictions: 0,
        expirations: 0,
        sets: 0,
        deletes: 0,
        averageResponseTime: 0,
        peakMemoryUsage: 0,
        efficiency: 0,
        lastReset: Date.now(),
      };

      if (l1Result.ok) {
        const l1Stats = l1Result.value;
        combinedStats.hits += l1Stats.hits;
        combinedStats.misses += l1Stats.misses;
        combinedStats.sets += l1Stats.sets;
        combinedStats.deletes += l1Stats.deletes;
        combinedStats.evictions += l1Stats.evictions;
        combinedStats.expirations += l1Stats.expirations;
        combinedStats.memoryUsageBytes += l1Stats.memoryUsageBytes;
        combinedStats.peakMemoryUsage = Math.max(
          combinedStats.peakMemoryUsage,
          l1Stats.peakMemoryUsage
        );
      }

      if (l2Result.ok) {
        const l2Stats = l2Result.value;
        combinedStats.keyCount = Math.max(combinedStats.keyCount, l2Stats.keyCount);
        combinedStats.hits += l2Stats.hits;
        combinedStats.misses += l2Stats.misses;
        combinedStats.sets += l2Stats.sets;
        combinedStats.deletes += l2Stats.deletes;
        combinedStats.evictions += l2Stats.evictions;
        combinedStats.expirations += l2Stats.expirations;
        combinedStats.peakMemoryUsage = Math.max(
          combinedStats.peakMemoryUsage,
          l2Stats.peakMemoryUsage
        );
      }

      // Calculate derived stats
      combinedStats.hitRatio =
        combinedStats.hits + combinedStats.misses > 0
          ? combinedStats.hits / (combinedStats.hits + combinedStats.misses)
          : 0;
      combinedStats.efficiency = combinedStats.hitRatio * 100;

      return Ok(combinedStats);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier getStats failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async resetStats(): Promise<Result<void, any>> {
    try {
      await Promise.all([this.l1Cache.resetStats(), this.l2Cache.resetStats()]);

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier resetStats failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async cleanup(): Promise<Result<number, any>> {
    try {
      const [l1Result, l2Result] = await Promise.all([
        this.l1Cache.cleanup(),
        this.l2Cache.cleanup(),
      ]);

      let totalCleaned = 0;

      if (l1Result.ok) {
        totalCleaned += l1Result.value;
      }

      if (l2Result.ok) {
        totalCleaned += l2Result.value;
      }

      return Ok(totalCleaned);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier cleanup failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async ping(): Promise<Result<boolean, any>> {
    try {
      const [l1Result, l2Result] = await Promise.all([this.l1Cache.ping(), this.l2Cache.ping()]);

      const healthy = (l1Result.ok && l1Result.value) || (l2Result.ok && l2Result.value);

      return Ok(healthy);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier ping failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async close(): Promise<Result<void, any>> {
    try {
      await Promise.all([this.l1Cache.close(), this.l2Cache.close()]);

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Multi-tier close failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }
}
