import 'reflect-metadata';
import { injectable, inject } from 'inversify';

import type { IKeyValueStore } from '../interfaces/store.interface';
import type { StoreOptions, MultiTierConfig } from '../types/cache.types';
import { StoreType } from '../enums/store.enums';
import { getGlobalConfig, type MemoryStoreConfig, type RedisStoreConfig, type Logger, type ConfigManager } from '../core/config';
import { CONFIG_TYPES } from '../inversify/types/config.types';
import { InMemoryStore } from '../stores/in-memory-store';
import { EnhancedMemoryStore } from '../stores/enhanced-memory-store';
import { EnhancedRedisStore } from '../stores/enhanced-redis-store';
import { NamespacedStore } from '../decorators/namespaced-store';
import { MultiTierStore } from '../stores/multi-tier-store';

/**
 * Store factory interface for creating cache stores
 */
export interface IStoreFactory {
  createStore<V = unknown>(options: StoreOptions): Promise<IKeyValueStore<V>>;
  createProductionStore<V = unknown>(namespace?: string): Promise<IKeyValueStore<V>>;
  createStoreFromUrl<V = unknown>(url: string, namespace?: string): Promise<IKeyValueStore<V>>;
}

/**
 * Factory service for creating and configuring cache stores
 */
@injectable()
export class StoreFactory implements IStoreFactory {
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
   * Creates a store instance based on the provided options
   */
  public async createStore<V = unknown>(options: StoreOptions): Promise<IKeyValueStore<V>> {
    this.logger.debug('Creating store', { type: options.type, namespace: options.namespace });

    let baseStore: IKeyValueStore<V>;

    switch (options.type) {
      case StoreType.IN_MEMORY:
        baseStore = await this.createInMemoryStore<V>();
        break;

      case StoreType.ENHANCED_MEMORY:
        baseStore = await this.createEnhancedMemoryStore<V>(options.memoryConfig);
        break;

      case StoreType.REDIS:
        baseStore = await this.createRedisStore<V>(options.redisConfig);
        break;

      case StoreType.MULTI_TIER:
        baseStore = await this.createMultiTierStore<V>(options.multiTierConfig);
        break;

      default:
        throw new Error(`Unsupported store type: ${options.type}`);
    }

    // Apply namespace wrapper if specified
    if (options.namespace) {
      return new NamespacedStore<V>(baseStore, options.namespace);
    }

    return baseStore;
  }

  /**
   * Creates a production-ready store with improved resilience
   */
  public async createProductionStore<V = unknown>(namespace?: string): Promise<IKeyValueStore<V>> {
    // First try Redis with connection validation
    try {
      const redisStore = await this.createRedisStore<V>();
      
      // Test Redis connection with timeout
      const pingResult = await Promise.race([
        redisStore.ping(),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Redis ping timeout')), 5000)
        )
      ]);
      
      if (!pingResult.ok) {
        await redisStore.close(); // Clean up failed connection
        throw new Error(`Redis ping failed: ${pingResult.error?.message}`);
      }
      
      this.logger.info('Production store using Redis', {
        host: this.config.get('stores')?.redis?.host,
        port: this.config.get('stores')?.redis?.port
      });
      return namespace ? new NamespacedStore<V>(redisStore, namespace) : redisStore;
    } catch (error) {
      // Fall back to enhanced memory store with warning
      this.logger.warn('Redis not available, falling back to enhanced memory store', { 
        error: error instanceof Error ? error.message : String(error),
        fallbackConfig: {
          maxItems: 10000,
          maxMemoryMB: 100,
          ttlMinutes: 30
        }
      });
      
      const memoryStore = await this.createEnhancedMemoryStore<V>({
        maxItems: 10000,
        maxMemoryBytes: 100 * 1024 * 1024, // 100MB
        defaultTtl: 30 * 60 * 1000, // 30 minutes
        enableStats: true,
        autoCleanup: true,
        cleanupIntervalMs: 60 * 1000, // 1 minute
      });
      
      return namespace ? new NamespacedStore<V>(memoryStore, namespace) : memoryStore;
    }
  }

  /**
   * Creates a store from URL configuration
   */
  public async createStoreFromUrl<V = unknown>(url: string, namespace?: string): Promise<IKeyValueStore<V>> {
    const urlObj = new URL(url);
    
    if (urlObj.protocol === 'redis:') {
      const redisConfig: Partial<RedisStoreConfig> = {
        host: urlObj.hostname,
        port: parseInt(urlObj.port) || 6379,
        password: urlObj.password || undefined,
      };
      const store = await this.createRedisStore<V>(redisConfig);
      return namespace ? new NamespacedStore<V>(store, namespace) : store;
    }
    
    if (urlObj.protocol === 'memory:') {
      const params = new URLSearchParams(urlObj.search);
      const memoryConfig: Partial<MemoryStoreConfig> = {
        maxItems: params.has('maxItems') ? parseInt(params.get('maxItems')!) : undefined,
        defaultTtl: params.has('ttlMs') ? parseInt(params.get('ttlMs')!) : undefined,
      };
      const store = await this.createEnhancedMemoryStore<V>(memoryConfig);
      return namespace ? new NamespacedStore<V>(store, namespace) : store;
    }
    
    throw new Error(`Unsupported URL protocol: ${urlObj.protocol}`);
  }

  /**
   * Creates a basic in-memory store
   */
  private async createInMemoryStore<V>(): Promise<IKeyValueStore<V>> {
    return new InMemoryStore<V>();
  }

  /**
   * Creates an enhanced memory store with configuration
   */
  private async createEnhancedMemoryStore<V>(
    customConfig?: Partial<MemoryStoreConfig>
  ): Promise<IKeyValueStore<V>> {
    const config: ConfigManager = getGlobalConfig();
    const defaultConfig: MemoryStoreConfig | undefined = config.get('stores')?.memory;
    const finalConfig: Partial<MemoryStoreConfig> = {
      ...defaultConfig,
      ...customConfig,
    };

    return new EnhancedMemoryStore<V>(finalConfig);
  }

  /**
   * Creates a Redis store with improved connection validation
   */
  private async createRedisStore<V>(
    customConfig?: Partial<RedisStoreConfig>
  ): Promise<IKeyValueStore<V>> {
    const config = getGlobalConfig();
    const defaultConfig = config.get('stores')?.redis;
    const finalConfig: Partial<RedisStoreConfig> = {
      ...defaultConfig,
      ...customConfig,
    };

    const redisStore = new EnhancedRedisStore<V>(finalConfig);
    
    try {
      // Test the connection with timeout and retry
      let lastError: Error | undefined;
      const maxRetries = 3;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const pingResult = await Promise.race([
            redisStore.ping(),
            new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error('Connection timeout')), 3000)
            )
          ]);
          
          if (pingResult.ok) {
            this.logger.debug(`Redis connection successful on attempt ${attempt}`);
            return redisStore;
          }
          
          lastError = new Error(`Ping failed: ${pingResult.error?.message}`);
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          
          if (attempt < maxRetries) {
            this.logger.debug(`Redis connection attempt ${attempt} failed, retrying...`, {
              error: lastError.message
            });
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // Exponential backoff
          }
        }
      }
      
      throw lastError || new Error('Redis connection failed after retries');
    } catch (error) {
      await redisStore.close();
      throw error;
    }
  }

  /**
   * Creates a multi-tier store with resilient L1 + L2 configuration
   */
  private async createMultiTierStore<V>(
    config?: MultiTierConfig
  ): Promise<IKeyValueStore<V>> {
    // Always create L1 (memory) first as it's more reliable
    const l1Store = await this.createEnhancedMemoryStore<V>({
      maxItems: 5000,
      maxMemoryBytes: 50 * 1024 * 1024, // 50MB
      defaultTtl: config?.l1TtlMs ?? 2 * 60 * 1000, // 2 minutes
      enableStats: true,
    });
    
    try {
      // Try to create L2 (Redis)
      const l2Store = await this.createRedisStore<V>();
      
      this.logger.info('Multi-tier store created with Redis L2');
      return new MultiTierStore<V>(l1Store, l2Store, {
        l1TtlMs: 2 * 60 * 1000, // 2 minutes
        l2TtlMs: 30 * 60 * 1000, // 30 minutes
        populateL1OnL2Hit: true,
        writeThrough: true,
        ...config,
      });
    } catch (error) {
      // If Redis fails, use memory-only as L2
      this.logger.warn('Redis L2 failed, creating memory-only multi-tier store', {
        error: error instanceof Error ? error.message : String(error)
      });
      
      const l2Store = await this.createEnhancedMemoryStore<V>({
        maxItems: 10000,
        maxMemoryBytes: 100 * 1024 * 1024, // 100MB
        defaultTtl: config?.l2TtlMs ?? 30 * 60 * 1000, // 30 minutes
        enableStats: true,
      });
      
      return new MultiTierStore<V>(l1Store, l2Store, {
        l1TtlMs: 2 * 60 * 1000,
        l2TtlMs: 30 * 60 * 1000,
        populateL1OnL2Hit: true,
        writeThrough: false, // No need for write-through with memory L2
        ...config,
      });
    }
  }
}