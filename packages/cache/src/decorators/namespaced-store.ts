import type {
  SetOptions,
  GetOptions,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
} from '../types/store.types';
import type { IKeyValueStore } from '../interfaces/store.interface';
import { Ok, type Result } from '../core/result';
import type { StoreError } from '../core/errors';

/**
 * Namespaced store decorator that adds namespace prefix to all keys
 *
 * Features:
 * - Transparent key namespacing
 * - Isolation between different namespaces
 * - Pass-through of all IKeyValueStore operations
 * - Automatic key prefix/suffix handling
 */
export class NamespacedStore<V = unknown> implements IKeyValueStore<V> {
  constructor(
    private readonly innerStore: IKeyValueStore<V>,
    private readonly namespace: string
  ) {}

  private addNamespace(key: string): string {
    return `${this.namespace}:${key}`;
  }

  private removeNamespace(key: string): string {
    const prefix = `${this.namespace}:`;
    return key.startsWith(prefix) ? key.slice(prefix.length) : key;
  }

  async get(key: string, options?: GetOptions): Promise<Result<V | undefined, StoreError>> {
    return this.innerStore.get(this.addNamespace(key), options);
  }

  async set(key: string, value: V, options?: SetOptions): Promise<Result<void, StoreError>> {
    return this.innerStore.set(this.addNamespace(key), value, options);
  }

  async has(key: string): Promise<Result<boolean, StoreError>> {
    return this.innerStore.has(this.addNamespace(key));
  }

  async delete(key: string): Promise<Result<boolean, StoreError>> {
    return this.innerStore.delete(this.addNamespace(key));
  }

  async clear(): Promise<Result<void, StoreError>> {
    // For namespaced clear, we need to list keys and delete them
    // Use more efficient approach with pattern matching
    const keysResult = await this.innerStore.keys(`${this.namespace}:*`);
    if (!keysResult.ok) {
      return keysResult as Result<void, StoreError>;
    }

    if (keysResult.value.length === 0) {
      return Ok(undefined);
    }

    // Process deletions in batches to avoid overwhelming the store
    const batchSize = 100;
    for (let i = 0; i < keysResult.value.length; i += batchSize) {
      const batch = keysResult.value.slice(i, i + batchSize);
      const deleteResult = await this.innerStore.mdel(batch);
      if (!deleteResult.ok) {
        // Log the error but continue with remaining batches
        console.warn(`Failed to delete batch starting at index ${i}:`, deleteResult.error);
      }
    }

    return Ok(undefined);
  }

  async mget(keys: string[], options?: GetOptions): Promise<Result<Map<string, V>, StoreError>> {
    const namespacedKeys = keys.map(key => this.addNamespace(key));
    const result = await this.innerStore.mget(namespacedKeys, options);

    if (!result.ok) {
      return result;
    }

    // Remove namespace from returned keys
    const cleanedMap = new Map<string, V>();
    for (const [namespacedKey, value] of result.value.entries()) {
      const cleanKey = this.removeNamespace(namespacedKey);
      cleanedMap.set(cleanKey, value);
    }

    return Ok(cleanedMap);
  }

  async mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, StoreError>> {
    const namespacedOps = operations.map(op => ({
      ...op,
      key: this.addNamespace(op.key),
    }));

    const result = await this.innerStore.mset(namespacedOps);

    if (!result.ok) {
      return result;
    }

    // Remove namespace from successful keys
    const cleanedSuccessful = result.value.successful.map(key => this.removeNamespace(key));
    const cleanedFailed = result.value.failed.map(item => ({
      ...item,
      key: this.removeNamespace(item.key),
    }));

    return Ok({
      successful: cleanedSuccessful,
      failed: cleanedFailed,
    });
  }

  async mdel(keys: string[]): Promise<Result<BatchResult<string>, StoreError>> {
    const namespacedKeys = keys.map(key => this.addNamespace(key));
    const result = await this.innerStore.mdel(namespacedKeys);

    if (!result.ok) {
      return result;
    }

    // Remove namespace from returned keys
    const cleanedSuccessful = result.value.successful.map(key => this.removeNamespace(key));
    const cleanedFailed = result.value.failed.map(item => ({
      ...item,
      key: this.removeNamespace(item.key),
    }));

    return Ok({
      successful: cleanedSuccessful,
      failed: cleanedFailed,
    });
  }

  async getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, StoreError>> {
    return this.innerStore.getWithMetadata(this.addNamespace(key));
  }

  async updateTtl(key: string, ttlMs: number): Promise<Result<boolean, StoreError>> {
    return this.innerStore.updateTtl(this.addNamespace(key), ttlMs);
  }

  async getTtl(key: string): Promise<Result<number | undefined, StoreError>> {
    return this.innerStore.getTtl(this.addNamespace(key));
  }

  async keys(pattern?: string): Promise<Result<string[], StoreError>> {
    const namespacedPattern = pattern ? `${this.namespace}:${pattern}` : `${this.namespace}:*`;
    const result = await this.innerStore.keys(namespacedPattern);

    if (!result.ok) {
      return result;
    }

    // Remove namespace from returned keys
    const cleanedKeys = result.value.map(key => this.removeNamespace(key));
    return Ok(cleanedKeys);
  }

  async sizeof(key: string): Promise<Result<number | undefined, StoreError>> {
    return this.innerStore.sizeof(this.addNamespace(key));
  }

  async getByTag(tag: string): Promise<Result<Map<string, V>, StoreError>> {
    const result = await this.innerStore.getByTag(tag);

    if (!result.ok) {
      return result;
    }

    // Filter keys that belong to this namespace and remove namespace prefix
    const cleanedMap = new Map<string, V>();
    for (const [namespacedKey, value] of result.value.entries()) {
      if (namespacedKey.startsWith(`${this.namespace}:`)) {
        const cleanKey = this.removeNamespace(namespacedKey);
        cleanedMap.set(cleanKey, value);
      }
    }

    return Ok(cleanedMap);
  }

  async invalidateByTags(tags: string[]): Promise<Result<number, StoreError>> {
    // More efficient approach: invalidate all tags then clean up non-namespace keys
    const result = await this.innerStore.invalidateByTags(tags);
    if (!result.ok) {
      return result;
    }

    // Note: This invalidates all keys with these tags, not just namespace-specific ones
    // For true namespace isolation, we'd need tag namespacing too
    // This is a trade-off between performance and precision
    return result;
  }

  async getStats(): Promise<Result<StoreStats, StoreError>> {
    // Note: Stats are for the entire inner store, not just this namespace
    // In a production implementation, you might want to calculate namespace-specific stats
    return this.innerStore.getStats();
  }

  async resetStats(): Promise<Result<void, StoreError>> {
    // Note: This resets stats for the entire inner store
    return this.innerStore.resetStats();
  }

  async cleanup(): Promise<Result<number, StoreError>> {
    // For namespaced cleanup, we could filter to namespace-specific expired keys
    // For simplicity, delegate to inner store
    return this.innerStore.cleanup();
  }

  async ping(): Promise<Result<boolean, StoreError>> {
    return this.innerStore.ping();
  }

  async close(): Promise<Result<void, StoreError>> {
    return this.innerStore.close();
  }
}
