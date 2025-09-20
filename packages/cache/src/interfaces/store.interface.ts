import type { Result } from '../core/result';
import type { StoreError } from '../core/errors';
import type {
  SetOptions,
  GetOptions,
  StoredValue,
  BatchSetOperation,
  BatchResult,
  StoreStats,
  StoreEvent,
} from '../types/store.types';

/**
 * Core key-value store interface
 */
export interface IKeyValueStore<V = unknown> {
  // Core operations
  get(key: string, options?: GetOptions): Promise<Result<V | undefined, StoreError>>;
  set(key: string, value: V, options?: SetOptions): Promise<Result<void, StoreError>>;
  has(key: string): Promise<Result<boolean, StoreError>>;
  delete(key: string): Promise<Result<boolean, StoreError>>;
  clear(): Promise<Result<void, StoreError>>;

  // Batch operations
  mget(keys: string[], options?: GetOptions): Promise<Result<Map<string, V>, StoreError>>;
  mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, StoreError>>;
  mdel(keys: string[]): Promise<Result<BatchResult<string>, StoreError>>;

  // Advanced operations
  getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, StoreError>>;
  updateTtl(key: string, ttlMs: number): Promise<Result<boolean, StoreError>>;
  getTtl(key: string): Promise<Result<number | undefined, StoreError>>;
  keys(pattern?: string): Promise<Result<string[], StoreError>>;
  sizeof(key: string): Promise<Result<number | undefined, StoreError>>;

  // Tag-based operations
  getByTag(tag: string): Promise<Result<Map<string, V>, StoreError>>;
  invalidateByTags(tags: string[]): Promise<Result<number, StoreError>>;

  // Store management
  getStats(): Promise<Result<StoreStats, StoreError>>;
  resetStats(): Promise<Result<void, StoreError>>;
  cleanup(): Promise<Result<number, StoreError>>;
  ping(): Promise<Result<boolean, StoreError>>;
  close(): Promise<Result<void, StoreError>>;
}

/**
 * Extended interface for stores that support eviction policies
 */
export interface IEvictableStore<V = unknown> extends IKeyValueStore<V> {
  evict(count?: number): Promise<Result<string[], StoreError>>;
  getLruKeys(count: number): Promise<Result<string[], StoreError>>;
  getLfuKeys(count: number): Promise<Result<string[], StoreError>>;
}

/**
 * Interface for stores that support transactions
 */
export interface ITransactionalStore<V = unknown> extends IKeyValueStore<V> {
  transaction<T>(
    operations: (store: IKeyValueStore<V>) => Promise<T>
  ): Promise<Result<T, StoreError>>;
}

/**
 * Interface for stores that support pub/sub notifications
 */
export interface IObservableStore<V = unknown> extends IKeyValueStore<V> {
  subscribe(
    pattern: string,
    callback: (event: StoreEvent<V>) => void
  ): Promise<Result<string, StoreError>>;
  unsubscribe(subscriptionId: string): Promise<Result<boolean, StoreError>>;
}
