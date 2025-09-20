import type {
  SetOptions,
  GetOptions,
  ValueMetadata,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
} from '../types/store.types';
import type { IKeyValueStore, IEvictableStore } from '../interfaces/store.interface';
import { Ok, Err, type Result } from '../core/result';
import { createStoreError, StoreErrorCode } from '../core/errors';
import { getGlobalConfig, type MemoryStoreConfig } from '../core/config';

/**
 * Internal entry structure for stored values
 */
interface MemoryEntry<V> {
  value: V;
  metadata: ValueMetadata;
}

/**
 * LRU Node for eviction policy
 */
interface LRUNode {
  key: string;
  prev?: LRUNode;
  next?: LRUNode;
}

/**
 * Enhanced Memory Store implementation
 *
 * Features:
 * - TTL support with automatic expiration
 * - LRU/LFU/FIFO eviction policies
 * - Tag-based invalidation
 * - Batch operations
 * - Statistics tracking
 * - Memory usage monitoring
 * - Configurable cleanup intervals
 */
export class EnhancedMemoryStore<V = unknown> implements IKeyValueStore<V>, IEvictableStore<V> {
  private readonly map: Map<string, MemoryEntry<V>> = new Map();
  private readonly config: Required<MemoryStoreConfig>;
  private readonly tagIndex: Map<string, Set<string>> = new Map(); // tag -> keys
  private readonly keyTags: Map<string, Set<string>> = new Map(); // key -> tags

  // LRU tracking
  private readonly lruHead: LRUNode = {} as LRUNode;
  private readonly lruTail: LRUNode = {} as LRUNode;
  private readonly lruNodes: Map<string, LRUNode> = new Map();

  // Statistics with performance optimizations
  private stats = {
    keyCount: 0,
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    evictions: 0,
    expirations: 0,
    totalResponseTime: 0,
    operationCount: 0,
    peakMemoryUsage: 0,
    lastReset: Date.now(),
  };

  // Cached memory usage to avoid recalculation
  private cachedMemoryUsage = 0;
  private memoryDirty = false;

  private cleanupInterval?: NodeJS.Timeout;

  constructor(config?: Partial<MemoryStoreConfig>) {
    const globalConfig = getGlobalConfig();
    const defaultConfig = globalConfig.get('stores')?.memory || {};

    this.config = {
      maxMemoryBytes: config?.maxMemoryBytes ?? defaultConfig.maxMemoryBytes ?? 50 * 1024 * 1024,
      maxItems: config?.maxItems ?? defaultConfig.maxItems ?? 1000,
      cleanupIntervalMs: config?.cleanupIntervalMs ?? defaultConfig.cleanupIntervalMs ?? 60 * 1000,
      autoCleanup: config?.autoCleanup ?? defaultConfig.autoCleanup ?? true,
      defaultTtl: config?.defaultTtl ?? defaultConfig.defaultTtl ?? 5 * 60 * 1000,
      evictionPolicy: config?.evictionPolicy ?? defaultConfig.evictionPolicy ?? 'LRU',
      enableCompression: config?.enableCompression ?? defaultConfig.enableCompression ?? false,
      enableStats: config?.enableStats ?? defaultConfig.enableStats ?? true,
    };

    // Initialize LRU list
    this.lruHead.next = this.lruTail;
    this.lruTail.prev = this.lruHead;

    // Start cleanup if enabled
    if (this.config.autoCleanup) {
      this.startCleanup();
    }
  }

  /**
   * Retrieves a value by key
   */
  async get(key: string, options?: GetOptions): Promise<Result<V | undefined, any>> {
    const startTime = Date.now();

    try {
      const entry = this.map.get(key);

      if (!entry) {
        this.recordMiss();
        return Ok(options?.defaultValue as V | undefined);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.stats.expirations++;
        this.recordMiss();
        return Ok(options?.defaultValue as V | undefined);
      }

      // Update access metadata
      entry.metadata.lastAccessedAt = Date.now();
      entry.metadata.accessCount++;

      // Update TTL if requested
      if (options?.refreshTtl && entry.metadata.expiresAt) {
        const originalTtl = entry.metadata.expiresAt - entry.metadata.createdAt;
        entry.metadata.expiresAt = Date.now() + originalTtl;
      }

      // Update LRU position
      this.moveToHead(key);

      this.recordHit();
      this.recordResponseTime(Date.now() - startTime);

      return Ok(entry.value);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED, {
          key,
        })
      );
    }
  }

  /**
   * Stores a value with the given key
   */
  async set(key: string, value: V, options?: SetOptions): Promise<Result<void, any>> {
    const startTime = Date.now();

    try {
      const now = Date.now();
      const ttl = options?.ttlMs ?? this.config.defaultTtl;
      const sizeBytes = this.calculateSize(value);

      // Check if overwrite is allowed
      if (options?.overwrite === false && this.map.has(key)) {
        return Err(
          createStoreError(
            `Key "${key}" already exists and overwrite is disabled`,
            StoreErrorCode.INVALID_KEY,
            { key }
          )
        );
      }

      // Check memory limits
      if (sizeBytes > this.config.maxMemoryBytes) {
        return Err(
          createStoreError(
            `Value size (${sizeBytes} bytes) exceeds maximum allowed (${this.config.maxMemoryBytes} bytes)`,
            StoreErrorCode.MEMORY_LIMIT_EXCEEDED,
            { sizeBytes, maxMemoryBytes: this.config.maxMemoryBytes }
          )
        );
      }

      // Evict if necessary with safeguards
      let evictionAttempts = 0;
      const maxEvictionAttempts = Math.min(10, this.map.size);
      
      while (this.needsEviction() && evictionAttempts < maxEvictionAttempts) {
        const evicted = await this.evict(1);
        if (!evicted.ok || evicted.value.length === 0) {
          break; // Can't evict anymore
        }
        evictionAttempts++;
      }
      
      // If still over limits after eviction attempts, throw error
      if (this.needsEviction()) {
        return Err(
          createStoreError(
            `Unable to free sufficient space after ${evictionAttempts} eviction attempts`,
            StoreErrorCode.MEMORY_LIMIT_EXCEEDED,
            { 
              currentSize: this.map.size,
              maxItems: this.config.maxItems,
              memoryUsage: this.calculateMemoryUsage(),
              maxMemory: this.config.maxMemoryBytes
            }
          )
        );
      }

      // Remove existing entry if present
      if (this.map.has(key)) {
        this.removeFromTags(key);
      }

      // Create metadata
      const metadata: ValueMetadata = {
        createdAt: now,
        lastAccessedAt: now,
        expiresAt: ttl ? now + ttl : undefined,
        sizeBytes,
        accessCount: 1,
        priority: options?.priority ?? 0,
        tags: options?.tags ?? [],
        metadata: options?.metadata ?? {},
      };

      // Store the entry
      this.map.set(key, { value, metadata });

      // Update tag indexes
      if (options?.tags) {
        this.addToTags(key, options.tags);
      }

      // Update LRU
      this.addToHead(key);

      // Invalidate memory cache since we added an entry
      this.invalidateMemoryCache();

      this.stats.sets++;
      this.recordResponseTime(Date.now() - startTime);
      this.updateMemoryStats();

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to set key "${key}": ${error}`, StoreErrorCode.OPERATION_FAILED, {
          key,
        })
      );
    }
  }

  /**
   * Checks if a key exists in the store
   */
  async has(key: string): Promise<Result<boolean, any>> {
    try {
      const entry = this.map.get(key);

      if (!entry) {
        return Ok(false);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.invalidateMemoryCache();
        this.stats.expirations++;
        return Ok(false);
      }

      return Ok(true);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to check key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Deletes a value by key
   */
  async delete(key: string): Promise<Result<boolean, any>> {
    try {
      const existed = this.map.delete(key);

      if (existed) {
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.invalidateMemoryCache();
        this.stats.deletes++;
      }

      return Ok(existed);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to delete key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Clears all values from the store
   */
  async clear(): Promise<Result<void, any>> {
    try {
      this.map.clear();
      this.tagIndex.clear();
      this.keyTags.clear();
      this.lruNodes.clear();

      // Reset LRU list
      this.lruHead.next = this.lruTail;
      this.lruTail.prev = this.lruHead;

      // Reset stats
      this.stats = {
        ...this.stats,
        keyCount: 0,
        lastReset: Date.now(),
      };

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to clear store: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Retrieves multiple values by keys
   */
  async mget(keys: string[], options?: GetOptions): Promise<Result<Map<string, V>, any>> {
    try {
      const result = new Map<string, V>();

      for (const key of keys) {
        const getResult = await this.get(key, options);
        if (getResult.ok && getResult.value !== undefined) {
          result.set(key, getResult.value);
        }
      }

      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get multiple keys: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          keys,
        })
      );
    }
  }

  /**
   * Sets multiple key-value pairs
   */
  async mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, any>> {
    try {
      const successful: string[] = [];
      const failed: Array<{ key: string; error: any }> = [];

      for (const op of operations) {
        const setResult = await this.set(op.key, op.value, op.options);
        if (setResult.ok) {
          successful.push(op.key);
        } else {
          failed.push({ key: op.key, error: setResult.error });
        }
      }

      return Ok({ successful, failed });
    } catch (error) {
      return Err(
        createStoreError(`Failed to set multiple keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Deletes multiple keys
   */
  async mdel(keys: string[]): Promise<Result<BatchResult<string>, any>> {
    try {
      const successful: string[] = [];
      const failed: Array<{ key: string; error: any }> = [];

      for (const key of keys) {
        const delResult = await this.delete(key);
        if (delResult.ok && delResult.value) {
          successful.push(key);
        } else if (!delResult.ok) {
          failed.push({ key, error: delResult.error });
        }
      }

      return Ok({ successful, failed });
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to delete multiple keys: ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { keys }
        )
      );
    }
  }

  /**
   * Gets a value with its metadata
   */
  async getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, any>> {
    try {
      const entry = this.map.get(key);

      if (!entry) {
        return Ok(undefined);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.stats.expirations++;
        return Ok(undefined);
      }

      // Update access metadata
      entry.metadata.lastAccessedAt = Date.now();
      entry.metadata.accessCount++;

      return Ok({
        value: entry.value,
        metadata: { ...entry.metadata },
      });
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get metadata for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Updates the TTL of an existing key
   */
  async updateTtl(key: string, ttlMs: number): Promise<Result<boolean, any>> {
    try {
      const entry = this.map.get(key);

      if (!entry) {
        return Ok(false);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.stats.expirations++;
        return Ok(false);
      }

      entry.metadata.expiresAt = Date.now() + ttlMs;
      return Ok(true);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to update TTL for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Gets the remaining TTL for a key
   */
  async getTtl(key: string): Promise<Result<number | undefined, any>> {
    try {
      const entry = this.map.get(key);

      if (!entry) {
        return Ok(undefined);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.stats.expirations++;
        return Ok(undefined);
      }

      if (!entry.metadata.expiresAt) {
        return Ok(undefined); // No expiration
      }

      const remaining = entry.metadata.expiresAt - Date.now();
      return Ok(remaining > 0 ? remaining : 0);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get TTL for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Lists all keys (use with caution on large stores)
   */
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
        createStoreError(`Failed to list keys: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          pattern,
        })
      );
    }
  }

  /**
   * Gets the size of a value in bytes
   */
  async sizeof(key: string): Promise<Result<number | undefined, any>> {
    try {
      const entry = this.map.get(key);

      if (!entry) {
        return Ok(undefined);
      }

      // Check expiration
      if (this.isExpired(entry.metadata)) {
        this.map.delete(key);
        this.removeFromTags(key);
        this.removeLRUNode(key);
        this.stats.expirations++;
        return Ok(undefined);
      }

      return Ok(entry.metadata.sizeBytes);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get size for key "${key}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  /**
   * Gets all keys associated with a tag
   */
  async getByTag(tag: string): Promise<Result<Map<string, V>, any>> {
    try {
      const result = new Map<string, V>();
      const keys = this.tagIndex.get(tag);

      if (!keys) {
        return Ok(result);
      }

      for (const key of keys) {
        const getResult = await this.get(key);
        if (getResult.ok && getResult.value !== undefined) {
          result.set(key, getResult.value);
        }
      }

      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to get keys by tag "${tag}": ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { tag }
        )
      );
    }
  }

  /**
   * Invalidates all keys associated with tags
   */
  async invalidateByTags(tags: string[]): Promise<Result<number, any>> {
    try {
      let invalidatedCount = 0;

      for (const tag of tags) {
        const keys = this.tagIndex.get(tag);
        if (keys) {
          for (const key of Array.from(keys)) {
            const deleteResult = await this.delete(key);
            if (deleteResult.ok && deleteResult.value) {
              invalidatedCount++;
            }
          }
        }
      }

      return Ok(invalidatedCount);
    } catch (error) {
      return Err(
        createStoreError(
          `Failed to invalidate by tags: ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { tags }
        )
      );
    }
  }

  /**
   * Gets store statistics
   */
  async getStats(): Promise<Result<StoreStats, any>> {
    try {
      const memoryUsage = this.calculateMemoryUsage();
      const hitRatio =
        this.stats.hits + this.stats.misses > 0
          ? this.stats.hits / (this.stats.hits + this.stats.misses)
          : 0;
      const averageResponseTime =
        this.stats.operationCount > 0
          ? this.stats.totalResponseTime / this.stats.operationCount
          : 0;
      const efficiency = hitRatio * 100;

      const storeStats: StoreStats = {
        keyCount: this.map.size,
        memoryUsageBytes: memoryUsage,
        hits: this.stats.hits,
        misses: this.stats.misses,
        hitRatio,
        evictions: this.stats.evictions,
        expirations: this.stats.expirations,
        sets: this.stats.sets,
        deletes: this.stats.deletes,
        averageResponseTime,
        peakMemoryUsage: this.stats.peakMemoryUsage,
        efficiency,
        lastReset: this.stats.lastReset,
      };

      return Ok(storeStats);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get stats: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Resets store statistics
   */
  async resetStats(): Promise<Result<void, any>> {
    try {
      this.stats = {
        keyCount: this.map.size,
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        evictions: 0,
        expirations: 0,
        totalResponseTime: 0,
        operationCount: 0,
        peakMemoryUsage: 0,
        lastReset: Date.now(),
      };

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to reset stats: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Clears expired items (manual cleanup)
   */
  async cleanup(): Promise<Result<number, any>> {
    try {
      let cleanedCount = 0;
      // const _now = Date.now();

      for (const [key, entry] of this.map.entries()) {
        if (this.isExpired(entry.metadata)) {
          this.map.delete(key);
          this.removeFromTags(key);
          this.removeLRUNode(key);
          cleanedCount++;
          this.stats.expirations++;
        }
      }
      
      // Invalidate memory cache if we cleaned anything
      if (cleanedCount > 0) {
        this.invalidateMemoryCache();
      }

      return Ok(cleanedCount);
    } catch (error) {
      return Err(createStoreError(`Failed to cleanup: ${error}`, StoreErrorCode.OPERATION_FAILED));
    }
  }

  /**
   * Checks the health of the store
   */
  async ping(): Promise<Result<boolean, any>> {
    try {
      // Perform a simple operation to verify store health
      await this.has('__ping__');
      return Ok(true);
    } catch (error) {
      return Err(
        createStoreError(`Health check failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Closes the store and cleans up resources
   */
  async close(): Promise<Result<void, any>> {
    try {
      // Clear cleanup interval
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
        delete (this as any).cleanupInterval;
      }

      // Clear all data structures to prevent memory leaks
      this.map.clear();
      this.tagIndex.clear();
      this.keyTags.clear();
      this.lruNodes.clear();
      
      // Reset LRU list pointers
      this.lruHead.next = this.lruTail;
      this.lruTail.prev = this.lruHead;
      
      // Reset stats
      this.stats = {
        keyCount: 0,
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        evictions: 0,
        expirations: 0,
        totalResponseTime: 0,
        operationCount: 0,
        peakMemoryUsage: 0,
        lastReset: Date.now(),
      };
      
      // Reset memory cache
      this.cachedMemoryUsage = 0;
      this.memoryDirty = false;

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Failed to close store: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Evicts items based on the configured policy
   */
  async evict(count?: number): Promise<Result<string[], any>> {
    try {
      const itemsToEvict = count ?? 1;
      const evictedKeys: string[] = [];

      for (let i = 0; i < itemsToEvict && this.map.size > 0; i++) {
        let keyToEvict: string | undefined;

        switch (this.config.evictionPolicy) {
          case 'LRU':
            keyToEvict = this.getLRUKey();
            break;
          case 'LFU':
            keyToEvict = this.getLFUKey();
            break;
          case 'FIFO':
            keyToEvict = this.getFIFOKey();
            break;
          default:
            keyToEvict = this.getLRUKey();
        }

        if (keyToEvict) {
          const deleteResult = await this.delete(keyToEvict);
          if (deleteResult.ok && deleteResult.value) {
            evictedKeys.push(keyToEvict);
            this.stats.evictions++;
          } else {
            // Break to prevent infinite loops on deletion failures
            break;
          }
        } else {
          break; // No more items to evict
        }
      }

      return Ok(evictedKeys);
    } catch (error) {
      return Err(
        createStoreError(`Failed to evict items: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Gets the least recently used keys
   */
  async getLruKeys(count: number): Promise<Result<string[], any>> {
    try {
      const keys: string[] = [];
      let current = this.lruTail.prev;

      while (current && current !== this.lruHead && keys.length < count) {
        keys.push(current.key);
        current = current.prev;
      }

      return Ok(keys);
    } catch (error) {
      return Err(
        createStoreError(`Failed to get LRU keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  /**
   * Gets the least frequently used keys
   */
  async getLfuKeys(count: number): Promise<Result<string[], any>> {
    try {
      const entries = Array.from(this.map.entries())
        .sort(([, a], [, b]) => a.metadata.accessCount - b.metadata.accessCount)
        .slice(0, count);

      return Ok(entries.map(([key]) => key));
    } catch (error) {
      return Err(
        createStoreError(`Failed to get LFU keys: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  // Private helper methods

  private isExpired(metadata: ValueMetadata): boolean {
    return metadata.expiresAt !== undefined && metadata.expiresAt <= Date.now();
  }

  private calculateSize(value: V): number {
    try {
      // More efficient size estimation without serialization
      if (value === null || value === undefined) return 8;
      if (typeof value === 'string') return value.length * 2; // UTF-16
      if (typeof value === 'number') return 8;
      if (typeof value === 'boolean') return 4;
      if (typeof value === 'object') {
        // Fast estimation for objects - avoid expensive JSON.stringify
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

  private calculateMemoryUsage(): number {
    if (!this.memoryDirty) {
      return this.cachedMemoryUsage;
    }
    
    let totalSize = 0;
    for (const entry of this.map.values()) {
      totalSize += entry.metadata.sizeBytes;
    }
    
    this.cachedMemoryUsage = totalSize;
    this.memoryDirty = false;
    return totalSize;
  }

  private invalidateMemoryCache(): void {
    this.memoryDirty = true;
  }

  private needsEviction(): boolean {
    return (
      this.map.size >= this.config.maxItems ||
      this.calculateMemoryUsage() >= this.config.maxMemoryBytes
    );
  }

  private addToTags(key: string, tags: string[]): void {
    this.keyTags.set(key, new Set(tags));

    for (const tag of tags) {
      if (!this.tagIndex.has(tag)) {
        this.tagIndex.set(tag, new Set());
      }
      this.tagIndex.get(tag)!.add(key);
    }
  }

  private removeFromTags(key: string): void {
    const tags = this.keyTags.get(key);
    if (tags) {
      for (const tag of tags) {
        const keys = this.tagIndex.get(tag);
        if (keys) {
          keys.delete(key);
          // Clean up empty tag sets to prevent memory leaks
          if (keys.size === 0) {
            this.tagIndex.delete(tag);
          }
        }
      }
      this.keyTags.delete(key);
    }
  }

  // LRU management
  private addToHead(key: string): void {
    let node = this.lruNodes.get(key);

    if (!node) {
      node = { key };
      this.lruNodes.set(key, node);
    } else {
      this.removeNode(node);
    }

    this.addNodeToHead(node);
  }

  private moveToHead(key: string): void {
    const node = this.lruNodes.get(key);
    if (node) {
      this.removeNode(node);
      this.addNodeToHead(node);
    }
  }

  private removeLRUNode(key: string): void {
    const node = this.lruNodes.get(key);
    if (node) {
      this.removeNode(node);
      this.lruNodes.delete(key);
      // Ensure node references are cleaned up to prevent memory leaks
      delete (node as any).prev;
      delete (node as any).next;
    }
  }

  private addNodeToHead(node: LRUNode): void {
    node.prev = this.lruHead;
    node.next = this.lruHead.next;

    if (this.lruHead.next) {
      this.lruHead.next.prev = node;
    }
    this.lruHead.next = node;
  }

  private removeNode(node: LRUNode): void {
    if (node.prev) {
      node.prev.next = node.next;
    }
    if (node.next) {
      node.next.prev = node.prev;
    }
  }

  private getLRUKey(): string | undefined {
    return this.lruTail.prev?.key;
  }

  private getLFUKey(): string | undefined {
    // More efficient LFU implementation
    let minAccessCount = Infinity;
    let lfuKey: string | undefined;
    let count = 0;
    const maxScan = Math.min(100, this.map.size); // Limit scanning for performance

    for (const [key, entry] of this.map.entries()) {
      if (entry.metadata.accessCount < minAccessCount) {
        minAccessCount = entry.metadata.accessCount;
        lfuKey = key;
      }
      
      // Limit scanning to prevent O(n) performance issues on large caches
      if (++count >= maxScan) {
        break;
      }
    }

    return lfuKey;
  }

  private getFIFOKey(): string | undefined {
    let oldestTime = Infinity;
    let fifoKey: string | undefined;
    let count = 0;
    const maxScan = Math.min(100, this.map.size); // Limit scanning for performance

    for (const [key, entry] of this.map.entries()) {
      if (entry.metadata.createdAt < oldestTime) {
        oldestTime = entry.metadata.createdAt;
        fifoKey = key;
      }
      
      // Limit scanning to prevent O(n) performance issues on large caches
      if (++count >= maxScan) {
        break;
      }
    }

    return fifoKey;
  }

  private recordHit(): void {
    this.stats.hits++;
  }

  private recordMiss(): void {
    this.stats.misses++;
  }

  private recordResponseTime(time: number): void {
    this.stats.totalResponseTime += time;
    this.stats.operationCount++;
  }

  private updateMemoryStats(): void {
    const currentUsage = this.calculateMemoryUsage();
    if (currentUsage > this.stats.peakMemoryUsage) {
      this.stats.peakMemoryUsage = currentUsage;
    }
  }

  private startCleanup(): void {
    this.cleanupInterval = setInterval(async () => {
      try {
        await this.cleanup();
      } catch (error) {
        // Log error but don't crash the application
        const config = getGlobalConfig();
        config.get('logger')?.error('Cleanup interval failed', { error });
      }
    }, this.config.cleanupIntervalMs);
    
    // Ensure cleanup interval is cleared if the process exits
    if (typeof process !== 'undefined') {
      process.on('exit', () => {
        if (this.cleanupInterval) {
          clearInterval(this.cleanupInterval);
        }
      });
    }
  }
}
