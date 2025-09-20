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
import { getGlobalConfig, type RedisStoreConfig } from '../core/config';

/**
 * Enhanced Redis Store implementation
 *
 * Features:
 * - Production-ready Redis integration
 * - Connection pooling and retry logic
 * - TTL support with Redis EXPIRE
 * - Batch operations with Redis pipeline
 * - JSON serialization for complex objects
 * - Comprehensive error handling
 * - Statistics tracking
 * - Tag-based invalidation
 */
export class EnhancedRedisStore<V = unknown> implements IKeyValueStore<V> {
  private redis: any = null;
  private readonly config: Required<RedisStoreConfig>;
  
  // Circuit breaker state
  private circuitBreakerState: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly circuitBreakerThreshold = 5;
  private readonly circuitBreakerTimeout = 30000; // 30 seconds

  // Statistics
  private stats = {
    keyCount: 0,
    hits: 0,
    misses: 0,
    operations: 0,
    errors: 0,
    sets: 0,
    deletes: 0,
    totalResponseTime: 0,
    operationCount: 0,
    peakMemoryUsage: 0,
    lastReset: Date.now(),
  };

  constructor(config?: Partial<RedisStoreConfig>) {
    const globalConfig = getGlobalConfig();
    const defaultConfig = globalConfig.get('stores')?.redis || {};

    this.config = {
      url: config?.url ?? defaultConfig.url ?? 'redis://localhost:6379',
      host: config?.host ?? defaultConfig.host ?? 'localhost',
      port: config?.port ?? defaultConfig.port ?? 6379,
      password: config?.password ?? defaultConfig.password ?? '',
      db: config?.db ?? defaultConfig.db ?? 0,
      connectTimeoutMs: config?.connectTimeoutMs ?? defaultConfig.connectTimeoutMs ?? 5000,
      commandTimeoutMs: config?.commandTimeoutMs ?? defaultConfig.commandTimeoutMs ?? 3000,
      keyPrefix: config?.keyPrefix ?? defaultConfig.keyPrefix ?? '',
      lazyConnect: config?.lazyConnect ?? defaultConfig.lazyConnect ?? true,
      maxRetriesPerRequest: config?.maxRetriesPerRequest ?? defaultConfig.maxRetriesPerRequest ?? 3,
      retryDelayOnFailover:
        config?.retryDelayOnFailover ?? defaultConfig.retryDelayOnFailover ?? 100,
    };

    // Don't initialize Redis in constructor to avoid blocking
    // Initialize lazily on first operation
  }

  /**
   * Initialize Redis connection with better error handling
   */
  private async initializeRedis(): Promise<void> {
    if (this.redis) {
      return; // Already initialized
    }

    try {
      const { default: Redis } = await import('ioredis');

      const options = {
        host: this.config.host,
        port: this.config.port,
        password: this.config.password || undefined,
        db: this.config.db,
        connectTimeout: this.config.connectTimeoutMs,
        commandTimeout: this.config.commandTimeoutMs,
        lazyConnect: this.config.lazyConnect,
        maxRetriesPerRequest: this.config.maxRetriesPerRequest,
        retryDelayOnFailover: this.config.retryDelayOnFailover,
        retryStrategy: (times: number) => {
          if (times > 3) {
            return null; // Stop retrying after 3 attempts
          }
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        // Add additional resilience options
        enableOfflineQueue: false, // Don't queue commands when disconnected
        reconnectOnError: (err: Error) => {
          const targetError = 'READONLY';
          return err.message.includes(targetError);
        },
      };

      if (this.config.url) {
        this.redis = new Redis(this.config.url, options);
      } else {
        this.redis = new Redis(options);
      }

      this.setupEventListeners();
    } catch (error) {
      const globalConfig = getGlobalConfig();
      globalConfig.get('logger')?.warn(
        'Redis is not available. Install ioredis to use EnhancedRedisStore:',
        { error: 'npm install ioredis' }
      );
      throw createStoreError('Redis dependency not found', StoreErrorCode.CONFIGURATION_ERROR);
    }
  }

  /**
   * Setup Redis event listeners
   */
  private setupEventListeners(): void {
    if (!this.redis) return;

    const config = getGlobalConfig();
    const logger = config.get('logger');

    this.redis.on('connect', () => {
      logger?.info('Redis connected successfully');
    });

    this.redis.on('error', (error: Error) => {
      // Suppress connection refused errors to prevent test pollution
      if (!error.message.includes('ECONNREFUSED')) {
        logger?.error('Redis connection error', { error: error.message });
      } else {
        logger?.debug('Redis connection refused (expected in test environment)', { error: error.message });
      }
      this.stats.errors++;
    });

    this.redis.on('reconnecting', () => {
      logger?.info('Redis reconnecting...');
    });

    this.redis.on('ready', () => {
      logger?.info('Redis client ready');
    });

    // Add error handler to prevent unhandled promise rejections
    this.redis.on('end', () => {
      logger?.debug('Redis connection ended');
    });
  }

  /**
   * Check circuit breaker state
   */
  private isCircuitBreakerOpen(): boolean {
    if (this.circuitBreakerState === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.circuitBreakerTimeout) {
        this.circuitBreakerState = 'HALF_OPEN';
        return false;
      }
      return true;
    }
    return false;
  }

  /**
   * Record success/failure for circuit breaker
   */
  private recordCircuitBreakerResult(success: boolean): void {
    if (success) {
      this.failureCount = 0;
      this.circuitBreakerState = 'CLOSED';
    } else {
      this.failureCount++;
      this.lastFailureTime = Date.now();
      if (this.failureCount >= this.circuitBreakerThreshold) {
        this.circuitBreakerState = 'OPEN';
      }
    }
  }

  /**
   * Ensure Redis connection is ready with timeout and error handling
   */
  private async ensureConnection(): Promise<void> {
    // Check circuit breaker
    if (this.isCircuitBreakerOpen()) {
      throw createStoreError(
        'Redis circuit breaker is OPEN - too many failures',
        StoreErrorCode.CONNECTION_FAILED
      );
    }

    if (!this.redis) {
      await this.initializeRedis();
    }

    if (this.redis.status !== 'ready' && this.redis.status !== 'connecting') {
      try {
        await Promise.race([
          this.redis.connect(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Connection timeout')), this.config.connectTimeoutMs)
          )
        ]);
        this.recordCircuitBreakerResult(true);
      } catch (error) {
        this.recordCircuitBreakerResult(false);
        throw createStoreError(
          `Redis connection failed: ${error}`,
          StoreErrorCode.CONNECTION_FAILED
        );
      }
    }

    // Wait for ready status if connecting
    if (this.redis.status === 'connecting') {
      try {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Connection timeout waiting for ready status'));
          }, this.config.connectTimeoutMs);
          
          this.redis.once('ready', () => {
            clearTimeout(timeout);
            resolve(true);
          });
          
          this.redis.once('error', (err: Error) => {
            clearTimeout(timeout);
            reject(err);
          });
        });
        this.recordCircuitBreakerResult(true);
      } catch (error) {
        this.recordCircuitBreakerResult(false);
        throw error;
      }
    }
  }

  /**
   * Get Redis key with prefix
   */
  private getRedisKey(key: string): string {
    return this.config.keyPrefix ? `${this.config.keyPrefix}:${key}` : key;
  }

  /**
   * Create metadata key
   */
  private getMetadataKey(key: string): string {
    return `${this.getRedisKey(key)}:meta`;
  }

  /**
   * Create tag index key
   */
  private getTagKey(tag: string): string {
    return this.config.keyPrefix ? `${this.config.keyPrefix}:tag:${tag}` : `tag:${tag}`;
  }

  /**
   * Serialize value for storage
   */
  private serialize(value: V): string {
    const config = getGlobalConfig();
    const serializer = config.get('serialization')?.serializer || JSON.stringify;
    return serializer(value);
  }

  /**
   * Deserialize value from storage
   */
  private deserialize(data: string): V {
    const config = getGlobalConfig();
    const deserializer = config.get('serialization')?.deserializer || JSON.parse;
    return deserializer(data);
  }

  async get(key: string, options?: GetOptions): Promise<Result<V | undefined, any>> {
    const startTime = Date.now();

    try {
      await this.ensureConnection();
      this.stats.operations++;

      const redisKey = this.getRedisKey(key);
      const pipeline = this.redis.pipeline();

      pipeline.get(redisKey);
      pipeline.get(this.getMetadataKey(key));

      if (options?.refreshTtl) {
        pipeline.ttl(redisKey);
      }

      const results = await pipeline.exec();

      if (!results || results.some((result: any) => result && result[0])) {
        this.stats.errors++;
        return Err(
          createStoreError('Redis pipeline failed', StoreErrorCode.OPERATION_FAILED, { key })
        );
      }

      const [valueResult, metaResult, ttlResult] = results;
      const rawValue = valueResult?.[1] as string | null;
      const rawMeta = metaResult?.[1] as string | null;

      if (rawValue === null) {
        this.stats.misses++;
        this.recordResponseTime(Date.now() - startTime);
        return Ok(options?.defaultValue as V | undefined);
      }

      // Parse metadata if available
      let metadata: ValueMetadata | null = null;
      if (rawMeta) {
        try {
          metadata = JSON.parse(rawMeta);
        } catch {
          // Ignore metadata parsing errors
        }
      }

      // Check expiration
      if (metadata?.expiresAt && metadata.expiresAt <= Date.now()) {
        // Clean up expired key
        await this.redis.del(redisKey, this.getMetadataKey(key));
        this.stats.misses++;
        this.recordResponseTime(Date.now() - startTime);
        return Ok(options?.defaultValue as V | undefined);
      }

      // Refresh TTL if requested
      if (options?.refreshTtl && ttlResult && ttlResult[1] !== -1) {
        const ttl = ttlResult[1] as number;
        await this.redis.expire(redisKey, ttl);
      }

      // Update access metadata
      if (metadata && options?.updateStats !== false) {
        metadata.lastAccessedAt = Date.now();
        metadata.accessCount++;
        await this.redis.set(this.getMetadataKey(key), JSON.stringify(metadata));
      }

      const value = this.deserialize(rawValue);
      this.stats.hits++;
      this.recordResponseTime(Date.now() - startTime);

      return Ok(value);
    } catch (error) {
      this.stats.errors++;
      this.recordResponseTime(Date.now() - startTime);
      return Err(
        createStoreError(`Redis get failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async set(key: string, value: V, options?: SetOptions): Promise<Result<void, any>> {
    const startTime = Date.now();

    try {
      await this.ensureConnection();
      this.stats.operations++;

      const redisKey = this.getRedisKey(key);

      // Check if overwrite is allowed
      if (options?.overwrite === false) {
        const exists = await this.redis.exists(redisKey);
        if (exists) {
          return Err(
            createStoreError(
              `Key "${key}" already exists and overwrite is disabled`,
              StoreErrorCode.INVALID_KEY
            )
          );
        }
      }

      const serializedValue = this.serialize(value);
      const now = Date.now();

      // Create metadata
      const metadata: ValueMetadata = {
        createdAt: now,
        lastAccessedAt: now,
        expiresAt: options?.ttlMs ? now + options.ttlMs : undefined,
        sizeBytes: serializedValue.length,
        accessCount: 1,
        priority: options?.priority ?? 0,
        tags: options?.tags ?? [],
        metadata: options?.metadata ?? {},
      };

      const pipeline = this.redis.pipeline();

      if (options?.ttlMs) {
        pipeline.setex(redisKey, Math.ceil(options.ttlMs / 1000), serializedValue);
      } else {
        pipeline.set(redisKey, serializedValue);
      }

      pipeline.set(this.getMetadataKey(key), JSON.stringify(metadata));

      if (options?.ttlMs) {
        pipeline.expire(this.getMetadataKey(key), Math.ceil(options.ttlMs / 1000));
      }

      // Handle tags
      if (options?.tags && options.tags.length > 0) {
        for (const tag of options.tags) {
          pipeline.sadd(this.getTagKey(tag), redisKey);
          if (options.ttlMs) {
            pipeline.expire(this.getTagKey(tag), Math.ceil(options.ttlMs / 1000));
          }
        }
      }

      const results = await pipeline.exec();

      if (!results || results.some((result: any) => result && result[0])) {
        this.stats.errors++;
        return Err(
          createStoreError('Redis pipeline failed', StoreErrorCode.OPERATION_FAILED, { key })
        );
      }

      this.stats.sets++;
      this.recordResponseTime(Date.now() - startTime);
      return Ok(undefined);
    } catch (error) {
      this.stats.errors++;
      this.recordResponseTime(Date.now() - startTime);
      return Err(
        createStoreError(`Redis set failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async has(key: string): Promise<Result<boolean, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      const exists = await this.redis.exists(this.getRedisKey(key));
      return Ok(exists === 1);
    } catch (error) {
      this.stats.errors++;
      return Err(
        createStoreError(`Redis has failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async delete(key: string): Promise<Result<boolean, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      const redisKey = this.getRedisKey(key);

      // Get metadata to clean up tags
      const metaResult = await this.redis.get(this.getMetadataKey(key));
      let tags: string[] = [];

      if (metaResult) {
        try {
          const metadata = JSON.parse(metaResult);
          tags = metadata.tags || [];
        } catch {
          // Ignore parsing errors
        }
      }

      const pipeline = this.redis.pipeline();
      pipeline.del(redisKey);
      pipeline.del(this.getMetadataKey(key));

      // Clean up tag indexes
      for (const tag of tags) {
        pipeline.srem(this.getTagKey(tag), redisKey);
      }

      const results = await pipeline.exec();

      if (!results) {
        return Err(
          createStoreError('Redis pipeline failed', StoreErrorCode.OPERATION_FAILED, { key })
        );
      }

      const deleted = (results[0]?.[1] as number) || 0;
      this.stats.deletes++;

      return Ok(deleted > 0);
    } catch (error) {
      this.stats.errors++;
      return Err(
        createStoreError(`Redis delete failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async clear(): Promise<Result<void, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      if (this.config.keyPrefix) {
        // Only clear keys with our prefix
        const keys = await this.redis.keys(`${this.config.keyPrefix}:*`);
        if (keys.length > 0) {
          await this.redis.del(...keys);
        }
      } else {
        await this.redis.flushdb();
      }

      // Reset stats
      this.stats = {
        ...this.stats,
        keyCount: 0,
        lastReset: Date.now(),
      };

      return Ok(undefined);
    } catch (error) {
      this.stats.errors++;
      return Err(createStoreError(`Redis clear failed: ${error}`, StoreErrorCode.OPERATION_FAILED));
    }
  }

  async mget(keys: string[], _options?: GetOptions): Promise<Result<Map<string, V>, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      const redisKeys = keys.map(key => this.getRedisKey(key));
      const pipeline = this.redis.pipeline();

      redisKeys.forEach(redisKey => pipeline.get(redisKey));

      const results = await pipeline.exec();

      if (!results) {
        return Err(
          createStoreError('Redis mget pipeline failed', StoreErrorCode.OPERATION_FAILED, { keys })
        );
      }

      const resultMap = new Map<string, V>();

      for (let i = 0; i < keys.length; i++) {
        const result = results[i];
        if (result && !result[0] && result[1] !== null) {
          const value = this.deserialize(result[1] as string);
          resultMap.set(keys[i], value);
          this.stats.hits++;
        } else {
          this.stats.misses++;
        }
      }

      return Ok(resultMap);
    } catch (error) {
      this.stats.errors++;
      return Err(
        createStoreError(`Redis mget failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { keys })
      );
    }
  }

  async mset(operations: BatchSetOperation<V>[]): Promise<Result<BatchResult<string>, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      // Process in batches to avoid overwhelming Redis
      const batchSize = 100;
      const successful: string[] = [];
      const failed: Array<{ key: string; error: any }> = [];

      for (let i = 0; i < operations.length; i += batchSize) {
        const batch = operations.slice(i, i + batchSize);
        const pipeline = this.redis.pipeline();

        for (const op of batch) {
          try {
            const serializedValue = this.serialize(op.value);
            const redisKey = this.getRedisKey(op.key);

            if (op.options?.ttlMs) {
              pipeline.setex(redisKey, Math.ceil(op.options.ttlMs / 1000), serializedValue);
            } else {
              pipeline.set(redisKey, serializedValue);
            }

            successful.push(op.key);
          } catch (error) {
            failed.push({
              key: op.key,
              error: createStoreError(
                `Serialization failed: ${error}`,
                StoreErrorCode.SERIALIZATION_FAILED
              ),
            });
          }
        }

        try {
          await pipeline.exec();
        } catch (pipelineError) {
          // If pipeline fails, mark all operations in this batch as failed
          for (const op of batch) {
            if (!failed.some(f => f.key === op.key)) {
              failed.push({
                key: op.key,
                error: createStoreError(
                  `Pipeline execution failed: ${pipelineError}`,
                  StoreErrorCode.OPERATION_FAILED
                ),
              });
              const successIndex = successful.indexOf(op.key);
              if (successIndex > -1) {
                successful.splice(successIndex, 1);
              }
            }
          }
        }
      }

      this.stats.sets += successful.length;
      return Ok({ successful, failed });
    } catch (error) {
      this.stats.errors++;
      return Err(createStoreError(`Redis mset failed: ${error}`, StoreErrorCode.OPERATION_FAILED));
    }
  }

  async mdel(keys: string[]): Promise<Result<BatchResult<string>, any>> {
    try {
      await this.ensureConnection();
      this.stats.operations++;

      const redisKeys = keys.map(key => this.getRedisKey(key));
      const deletedCount = await this.redis.del(...redisKeys);

      // Redis doesn't tell us which specific keys were deleted
      // We assume all were successful if no error occurred
      const successful = keys.slice(0, deletedCount);
      const failed: Array<{ key: string; error: any }> = [];

      this.stats.deletes += successful.length;

      return Ok({ successful, failed });
    } catch (error) {
      this.stats.errors++;
      return Err(
        createStoreError(`Redis mdel failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { keys })
      );
    }
  }

  async getWithMetadata(key: string): Promise<Result<StoredValue<V> | undefined, any>> {
    try {
      await this.ensureConnection();

      const pipeline = this.redis.pipeline();
      pipeline.get(this.getRedisKey(key));
      pipeline.get(this.getMetadataKey(key));

      const results = await pipeline.exec();

      if (!results) {
        return Err(
          createStoreError('Redis pipeline failed', StoreErrorCode.OPERATION_FAILED, { key })
        );
      }

      const [valueResult, metaResult] = results;
      const rawValue = valueResult?.[1] as string | null;
      const rawMeta = metaResult?.[1] as string | null;

      if (rawValue === null) {
        return Ok(undefined);
      }

      let metadata: ValueMetadata;
      if (rawMeta) {
        try {
          metadata = JSON.parse(rawMeta);
        } catch {
          // Fallback metadata
          metadata = {
            createdAt: Date.now(),
            lastAccessedAt: Date.now(),
            sizeBytes: rawValue.length,
            accessCount: 1,
            priority: 0,
            tags: [],
            metadata: {},
          };
        }
      } else {
        metadata = {
          createdAt: Date.now(),
          lastAccessedAt: Date.now(),
          sizeBytes: rawValue.length,
          accessCount: 1,
          priority: 0,
          tags: [],
          metadata: {},
        };
      }

      const value = this.deserialize(rawValue);
      return Ok({ value, metadata });
    } catch (error) {
      return Err(
        createStoreError(
          `Redis getWithMetadata failed: ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { key }
        )
      );
    }
  }

  async updateTtl(key: string, ttlMs: number): Promise<Result<boolean, any>> {
    try {
      await this.ensureConnection();

      const redisKey = this.getRedisKey(key);
      const exists = await this.redis.exists(redisKey);

      if (!exists) {
        return Ok(false);
      }

      const result = await this.redis.expire(redisKey, Math.ceil(ttlMs / 1000));
      return Ok(result === 1);
    } catch (error) {
      return Err(
        createStoreError(`Redis updateTtl failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          key,
        })
      );
    }
  }

  async getTtl(key: string): Promise<Result<number | undefined, any>> {
    try {
      await this.ensureConnection();

      const ttl = await this.redis.ttl(this.getRedisKey(key));

      if (ttl === -2) {
        return Ok(undefined); // Key doesn't exist
      }

      if (ttl === -1) {
        return Ok(undefined); // Key exists but has no TTL
      }

      return Ok(ttl * 1000); // Convert to milliseconds
    } catch (error) {
      return Err(
        createStoreError(`Redis getTtl failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async keys(pattern: string = '*'): Promise<Result<string[], any>> {
    try {
      await this.ensureConnection();

      const searchPattern = this.config.keyPrefix ? `${this.config.keyPrefix}:${pattern}` : pattern;

      const allKeys = await this.redis.keys(searchPattern);

      // Remove prefix and filter out metadata keys
      const filteredKeys = allKeys
        .filter((key: string) => !key.includes(':meta') && !key.includes(':tag:'))
        .map((key: string) => {
          if (this.config.keyPrefix && key.startsWith(`${this.config.keyPrefix}:`)) {
            return key.slice(this.config.keyPrefix.length + 1);
          }
          return key;
        });

      return Ok(filteredKeys);
    } catch (error) {
      return Err(
        createStoreError(`Redis keys failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          pattern,
        })
      );
    }
  }

  async sizeof(key: string): Promise<Result<number | undefined, any>> {
    try {
      await this.ensureConnection();

      const size = await this.redis.strlen(this.getRedisKey(key));
      return Ok(size > 0 ? size : undefined);
    } catch (error) {
      return Err(
        createStoreError(`Redis sizeof failed: ${error}`, StoreErrorCode.OPERATION_FAILED, { key })
      );
    }
  }

  async getByTag(tag: string): Promise<Result<Map<string, V>, any>> {
    try {
      await this.ensureConnection();

      const tagKey = this.getTagKey(tag);
      const redisKeys = await this.redis.smembers(tagKey);

      if (redisKeys.length === 0) {
        return Ok(new Map());
      }

      const result = new Map<string, V>();
      const pipeline = this.redis.pipeline();

      redisKeys.forEach((redisKey: string) => pipeline.get(redisKey));

      const results = await pipeline.exec();

      if (results) {
        for (let i = 0; i < redisKeys.length; i++) {
          const result_item = results[i];
          if (result_item && !result_item[0] && result_item[1] !== null) {
            const value = this.deserialize(result_item[1] as string);
            // Extract original key from redis key
            let originalKey = redisKeys[i];
            if (this.config.keyPrefix && originalKey.startsWith(`${this.config.keyPrefix}:`)) {
              originalKey = originalKey.slice(this.config.keyPrefix.length + 1);
            }
            result.set(originalKey, value);
          }
        }
      }

      return Ok(result);
    } catch (error) {
      return Err(
        createStoreError(`Redis getByTag failed: ${error}`, StoreErrorCode.OPERATION_FAILED, {
          tag,
        })
      );
    }
  }

  async invalidateByTags(tags: string[]): Promise<Result<number, any>> {
    try {
      await this.ensureConnection();

      let invalidatedCount = 0;

      for (const tag of tags) {
        const tagKey = this.getTagKey(tag);
        const redisKeys = await this.redis.smembers(tagKey);

        if (redisKeys.length > 0) {
          const deletedCount = await this.redis.del(...redisKeys);
          invalidatedCount += deletedCount;

          // Clean up the tag set
          await this.redis.del(tagKey);
        }
      }

      return Ok(invalidatedCount);
    } catch (error) {
      return Err(
        createStoreError(
          `Redis invalidateByTags failed: ${error}`,
          StoreErrorCode.OPERATION_FAILED,
          { tags }
        )
      );
    }
  }

  async getStats(): Promise<Result<StoreStats, any>> {
    try {
      await this.ensureConnection();

      const info = await this.redis.info('keyspace');
      const keyCount = this.parseKeyCount(info);

      const hitRatio =
        this.stats.hits + this.stats.misses > 0
          ? this.stats.hits / (this.stats.hits + this.stats.misses)
          : 0;

      const averageResponseTime =
        this.stats.operationCount > 0
          ? this.stats.totalResponseTime / this.stats.operationCount
          : 0;

      return Ok({
        keyCount,
        memoryUsageBytes: 0, // Would need Redis MEMORY USAGE command
        hits: this.stats.hits,
        misses: this.stats.misses,
        hitRatio,
        evictions: 0, // Redis handles eviction internally
        expirations: 0, // Redis handles expiration internally
        sets: this.stats.sets,
        deletes: this.stats.deletes,
        averageResponseTime,
        peakMemoryUsage: this.stats.peakMemoryUsage,
        efficiency: hitRatio * 100,
        lastReset: this.stats.lastReset,
      });
    } catch (error) {
      return Err(
        createStoreError(`Redis getStats failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  private parseKeyCount(info: string): number {
    const match = info.match(/keys=(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  async resetStats(): Promise<Result<void, any>> {
    try {
      this.stats = {
        keyCount: 0,
        hits: 0,
        misses: 0,
        operations: 0,
        errors: 0,
        sets: 0,
        deletes: 0,
        totalResponseTime: 0,
        operationCount: 0,
        peakMemoryUsage: 0,
        lastReset: Date.now(),
      };

      return Ok(undefined);
    } catch (error) {
      return Err(
        createStoreError(`Redis resetStats failed: ${error}`, StoreErrorCode.OPERATION_FAILED)
      );
    }
  }

  async cleanup(): Promise<Result<number, any>> {
    // Redis handles TTL cleanup automatically
    return Ok(0);
  }

  async ping(): Promise<Result<boolean, any>> {
    try {
      await this.ensureConnection();
      const result = await this.redis.ping();
      return Ok(result === 'PONG');
    } catch (error) {
      return Err(createStoreError(`Redis ping failed: ${error}`, StoreErrorCode.CONNECTION_FAILED));
    }
  }

  async close(): Promise<Result<void, any>> {
    try {
      if (this.redis) {
        // Remove all event listeners to prevent memory leaks
        try {
          this.redis.removeAllListeners();
        } catch (listenerError) {
          // Log but continue
          const globalConfig = getGlobalConfig();
          globalConfig.get('logger')?.warn('Failed to remove Redis event listeners', { error: listenerError });
        }

        // Gracefully close Redis connection
        try {
          await Promise.race([
            this.redis.disconnect(),
            new Promise((resolve) => setTimeout(resolve, 5000)) // 5 second timeout
          ]);
        } catch (disconnectError) {
          // Force quit if graceful disconnect fails
          try {
            this.redis.disconnect(true);
          } catch (quitError) {
            // Log but don't fail
            const globalConfig = getGlobalConfig();
            globalConfig.get('logger')?.warn('Force Redis disconnect failed', { error: quitError });
          }
        }
        this.redis = null;
      }

      // Reset stats
      this.stats = {
        keyCount: 0,
        hits: 0,
        misses: 0,
        operations: 0,
        errors: 0,
        sets: 0,
        deletes: 0,
        totalResponseTime: 0,
        operationCount: 0,
        peakMemoryUsage: 0,
        lastReset: Date.now(),
      };

      return Ok(undefined);
    } catch (error) {
      return Err(createStoreError(`Redis close failed: ${error}`, StoreErrorCode.OPERATION_FAILED));
    }
  }

  private recordResponseTime(time: number): void {
    this.stats.totalResponseTime += time;
    this.stats.operationCount++;
  }
}
