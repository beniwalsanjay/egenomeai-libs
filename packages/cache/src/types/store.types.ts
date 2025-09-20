import type { StoreError } from '../core/errors';

/**
 * Options for setting values in the store
 */
export interface SetOptions {
  /** Time-to-live in milliseconds */
  ttlMs?: number;
  /** Whether to overwrite existing values */
  overwrite?: boolean;
  /** Tags for cache invalidation */
  tags?: string[];
  /** Custom metadata */
  metadata?: Record<string, unknown>;
  /** Priority for eviction (higher = kept longer) */
  priority?: number;
}

/**
 * Options for getting values from the store
 */
export interface GetOptions {
  /** Whether to update TTL on access */
  refreshTtl?: boolean;
  /** Default value to return if key doesn't exist */
  defaultValue?: unknown;
  /** Whether to update access statistics */
  updateStats?: boolean;
}

/**
 * Metadata about a stored value
 */
export interface ValueMetadata {
  /** When the value was created (timestamp) */
  createdAt: number;
  /** When the value was last accessed (timestamp) */
  lastAccessedAt: number;
  /** When the value expires (timestamp), undefined if no expiration */
  expiresAt?: number;
  /** Size of the value in bytes */
  sizeBytes: number;
  /** Number of times the value has been accessed */
  accessCount: number;
  /** Priority for eviction */
  priority: number;
  /** Tags for invalidation */
  tags: string[];
  /** Custom metadata */
  metadata: Record<string, unknown>;
}

/**
 * Stored value with metadata
 */
export interface StoredValue<V> {
  value: V;
  metadata: ValueMetadata;
}

/**
 * Batch operation for setting multiple key-value pairs
 */
export interface BatchSetOperation<V> {
  key: string;
  value: V;
  options?: SetOptions;
}

/**
 * Result of a batch operation
 */
export interface BatchResult<T> {
  successful: T[];
  failed: Array<{ key: string; error: StoreError }>;
}

/**
 * Store statistics
 */
export interface StoreStats {
  /** Total number of keys */
  keyCount: number;
  /** Total memory usage in bytes */
  memoryUsageBytes: number;
  /** Number of cache hits */
  hits: number;
  /** Number of cache misses */
  misses: number;
  /** Hit ratio (hits / (hits + misses)) */
  hitRatio: number;
  /** Number of evicted items */
  evictions: number;
  /** Number of expired items */
  expirations: number;
  /** Number of items added */
  sets: number;
  /** Number of items deleted */
  deletes: number;
  /** Average response time in milliseconds */
  averageResponseTime: number;
  /** Peak memory usage */
  peakMemoryUsage: number;
  /** Cache efficiency score (0-100) */
  efficiency: number;
  /** Last reset timestamp */
  lastReset: number;
}

/**
 * Store event for pub/sub notifications
 */
export interface StoreEvent<V> {
  type: 'set' | 'delete' | 'expire' | 'evict';
  key: string;
  value?: V;
  timestamp: number;
  metadata?: ValueMetadata;
}
