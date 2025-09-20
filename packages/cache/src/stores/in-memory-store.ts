import 'reflect-metadata';
import type {
  SetOptions,
  GetOptions,
  ValueMetadata,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
} from '../types/store.types';
import type { IKeyValueStore } from '../interfaces/store.interface';
import { Ok, Err, type Result } from '../core/result';
import { createStoreError, StoreErrorCode } from '../core/errors';

/**
 * Legacy InMemoryStore - Simple implementation
 * For advanced features, use EnhancedMemoryStore instead
 *
 * Features:
 * - Simple in-memory Map-based storage
 * - Overwrite protection support
 * - Basic batch operations
 * - Result pattern integration
 * - Error handling with proper error codes
 */
export class InMemoryStore<V = unknown> implements IKeyValueStore<V> {
  private map: Map<string, V> = new Map<string, V>();

  async get(key: string, options?: GetOptions): Promise<Result<V | undefined, any>> {
    try {
      const value = this.map.get(key);
      return Ok(value !== undefined ? value : (options?.defaultValue as V | undefined));
    } catch (error) {
      return Err(
        createStoreError(`Failed to get key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async set(key: string, value: V, options?: SetOptions): Promise<Result<void, any>> {
    try {
      if (this.map.has(key) && options?.overwrite === false) {
        return Err(
          createStoreError(
            `Key "${key}" already exists and overwrite is disabled`,
            StoreErrorCode.OPERATION_FAILED
          )
        );
      }
      this.map.set(key, value);
      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to set key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async has(key: string): Promise<Result<boolean, any>> {
    try {
      return Ok(this.map.has(key));
    } catch (error) {
      return Err(
        createStoreError(`Failed to check key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async delete(key: string): Promise<Result<boolean, any>> {
    try {
      return Ok(this.map.delete(key));
    } catch (error) {
      return Err(
        createStoreError(`Failed to delete key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async clear(): Promise<Result<void, any>> {
    try {
      this.map.clear();
      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to clear store: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  // Minimal implementations for new interface methods
  async mget(keys: string[], options?: GetOptions): Promise<Result<Map<string, V>, any>> {
    try {
      const result = new Map<string, V>();
      
      // More efficient batch operation - avoid repeated individual calls
      for (const key of keys) {
        const value = this.map.get(key);
        if (value !== undefined) {
          result.set(key, value);
        } else if (options?.defaultValue !== undefined) {
          result.set(key, options.defaultValue as V);
        }
      }
      
      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get multiple keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, any>> {
    try {
      const successful: string[] = [];
      const failed: Array<{ key: string; error: any }> = [];

      // More efficient batch operation - check constraints once
      for (const op of operations) {
        try {
          if (this.map.has(op.key) && op.options?.overwrite === false) {
            failed.push({
              key: op.key,
              error: createStoreError(
                `Key "${op.key}" already exists and overwrite is disabled`,
                StoreErrorCode.OPERATION_FAILED
              ),
            });
            continue;
          }
          
          this.map.set(op.key, op.value);
          successful.push(op.key);
        } catch (error) {
          failed.push({ key: op.key, error });
        }
      }

      return Ok({ successful, failed });
    } catch (error) {
      return Err(
        createStoreError(`Failed to set multiple keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async mdel(keys: string[]): Promise<Result<BatchResult<string>, any>> {
    try {
      const successful: string[] = [];
      const failed: Array<{ key: string; error: any }> = [];

      // More efficient batch operation - direct map operations
      for (const key of keys) {
        try {
          const existed = this.map.delete(key);
          if (existed) {
            successful.push(key);
          }
          // Note: not adding to failed if key didn't exist - this is normal behavior
        } catch (error) {
          failed.push({ key, error });
        }
      }

      return Ok({ successful, failed });
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to delete multiple keys: ${error}`,
          StoreErrorCode.OPERATION_FAILED
        )
      );
    }
  }

  async getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, any>> {
    try {
      const value = this.map.get(key);
      if (value === undefined) {
        return Ok(undefined);
      }

      const metadata: ValueMetadata = {
        createdAt: Date.now(),
        lastAccessedAt: Date.now(),
        sizeBytes: this.calculateSize(value),
        accessCount: 1,
        priority: 0,
        tags: [],
        metadata: {},
      };

      return Ok({ value, metadata });
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get metadata for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED
        )
      );
    }
  }

  async updateTtl(key: string, _ttlMs: number): Promise<Result<boolean, any>> {
    // TTL not supported in basic implementation
    return Ok(this.map.has(key));
  }

  async getTtl(_key: string): Promise<Result<number | undefined, any>> {
    // TTL not supported in basic implementation
    return Ok(undefined);
  }

  async keys(pattern?: string): Promise<Result<string[], any>> {
    try {
      const allKeys = Array.from(this.map.keys());

      if (!pattern) {
        return Ok(allKeys);
      }

      const regex = new RegExp(pattern.replace(/\*/g, '.*'));
      const filteredKeys = allKeys.filter(key => regex.test(key));

      return Ok(filteredKeys);
    } catch (error) {
      return Err(
        createStoreError(`Failed to list keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async sizeof(key: string): Promise<Result<number | undefined, any>> {
    try {
      const value = this.map.get(key);
      if (value === undefined) {
        return Ok(undefined);
      }
      return Ok(this.calculateSize(value));
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get size for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED
        )
      );
    }
  }

  async getStats(): Promise<Result<StoreStats, any>> {
    try {
      const stats: StoreStats = {
        keyCount: this.map.size,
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
      return Ok(stats);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get stats: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async cleanup(): Promise<Result<number, any>> {
    return Ok(0); // No cleanup needed in basic implementation
  }

  async ping(): Promise<Result<boolean, any>> {
    try {
      return Ok(true);
    } catch (error) {
      return Err(
        createStoreError(`Health check failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async close(): Promise<Result<void, any>> {
    // No cleanup needed for in-memory implementation
    return Ok(undefined);
  }

  async getByTag(_tag: string): Promise<Result<Map<string, V>, any>> {
    // Tag functionality not supported in basic implementation
    return Ok(new Map<string, V>());
  }

  async invalidateByTags(_tags: string[]): Promise<Result<number, any>> {
    // Tag functionality not supported in basic implementation
    return Ok(0);
  }

  async resetStats(): Promise<Result<void, any>> {
    // No stats tracking in basic implementation
    return Ok(undefined);
  }

  /**
   * Efficient size calculation without expensive JSON serialization
   */
  private calculateSize(value: V): number {
    try {
      if (value === null || value === undefined) return 8;
      if (typeof value === 'string') return value.length * 2; // UTF-16
      if (typeof value === 'number') return 8;
      if (typeof value === 'boolean') return 4;
      if (typeof value === 'object') {
        if (Array.isArray(value)) {
          return value.length * 50; // Rough estimate per array element
        }
        return Object.keys(value as object).length * 100; // Rough estimate per object property
      }
      return 100; // Fallback size
    } catch {
      return 100; // Fallback size
    }
  }
}
