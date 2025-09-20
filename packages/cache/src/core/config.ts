/**
 * Configuration interface for the eGenome cache library
 */
export interface EGenomeCacheConfig {
  /** Default TTL for cache items in milliseconds */
  defaultTtlMs?: number;
  /** Maximum number of items in cache (for LRU implementations) */
  maxCacheSize?: number;
  /** Enable debug logging */
  debug?: boolean;
  /** Logger instance for custom logging */
  logger?: Logger;
  /** Serialization options */
  serialization?: {
    /** Enable JSON serialization for complex objects */
    enableJson?: boolean;
    /** Custom serializer function */
    serializer?: <T>(value: T) => string;
    /** Custom deserializer function */
    deserializer?: <T>(value: string) => T;
  };
  /** Cache eviction policy */
  evictionPolicy?: 'LRU' | 'LFU' | 'FIFO' | 'TTL_ONLY';
  /** Store-specific configurations */
  stores?: {
    /** In-memory store configuration */
    memory?: MemoryStoreConfig;
    /** Redis store configuration */
    redis?: RedisStoreConfig;
  };
}

/**
 * Configuration for in-memory store
 */
export interface MemoryStoreConfig {
  /** Maximum memory usage in bytes */
  maxMemoryBytes?: number;
  /** Maximum number of items */
  maxItems?: number;
  /** Check interval for TTL cleanup in milliseconds */
  cleanupIntervalMs?: number;
  /** Enable automatic cleanup of expired items */
  autoCleanup?: boolean;
  /** Default TTL for items */
  defaultTtl?: number;
  /** Eviction policy */
  evictionPolicy?: 'LRU' | 'LFU' | 'FIFO';
  /** Enable compression */
  enableCompression?: boolean;
  /** Enable statistics tracking */
  enableStats?: boolean;
}

/**
 * Configuration for Redis store
 */
export interface RedisStoreConfig {
  /** Redis connection URL */
  url?: string;
  /** Redis host */
  host?: string;
  /** Redis port */
  port?: number;
  /** Redis password */
  password?: string;
  /** Redis database number */
  db?: number;
  /** Connection timeout in milliseconds */
  connectTimeoutMs?: number;
  /** Command timeout in milliseconds */
  commandTimeoutMs?: number;
  /** Key prefix for namespacing */
  keyPrefix?: string;
  /** Enable lazy connection */
  lazyConnect?: boolean;
  /** Max retries per request */
  maxRetriesPerRequest?: number;
  /** Retry delay on failover */
  retryDelayOnFailover?: number;
}

/**
 * Logger interface for custom logging implementations
 */
export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: Required<Omit<EGenomeCacheConfig, 'logger' | 'stores'>> & {
  stores: {
    memory: Required<MemoryStoreConfig>;
    redis: Required<RedisStoreConfig>;
  };
} = {
  defaultTtlMs: 5 * 60 * 1000, // 5 minutes
  maxCacheSize: 10000, // Increased for better performance
  debug: false,
  serialization: {
    enableJson: true,
    serializer: JSON.stringify,
    deserializer: JSON.parse,
  },
  evictionPolicy: 'LRU',
  stores: {
    memory: {
      maxMemoryBytes: 128 * 1024 * 1024, // 128MB - more reasonable for production
      maxItems: 10000, // Increased capacity
      cleanupIntervalMs: 60 * 1000, // 1 minute - less frequent cleanup
      autoCleanup: true,
      defaultTtl: 5 * 60 * 1000, // 5 minutes
      evictionPolicy: 'LRU',
      enableCompression: false,
      enableStats: true,
    },
    redis: {
      url: 'redis://localhost:6379',
      host: 'localhost',
      port: 6379,
      password: '',
      db: 0,
      connectTimeoutMs: 5000,
      commandTimeoutMs: 3000,
      keyPrefix: '',
      lazyConnect: true,
      maxRetriesPerRequest: 2, // Reduced for faster failure detection
      retryDelayOnFailover: 100,
    },
  },
};

/**
 * Simple console logger implementation
 */
export class ConsoleLogger implements Logger {
  constructor(private readonly enableDebug: boolean = false) {}

  debug(message: string, meta?: Record<string, unknown>): void {
    if (this.enableDebug) {
      console.debug(`[DEBUG] ${message}`, meta ? JSON.stringify(meta) : '');
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    console.info(`[INFO] ${message}`, meta ? JSON.stringify(meta) : '');
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(`[WARN] ${message}`, meta ? JSON.stringify(meta) : '');
  }

  error(message: string, meta?: Record<string, unknown>): void {
    console.error(`[ERROR] ${message}`, meta ? JSON.stringify(meta) : '');
  }
}

/**
 * No-op logger that discards all log messages
 */
export class NoOpLogger implements Logger {
  debug(_message: string, _meta?: Record<string, unknown>): void {}
  info(_message: string, _meta?: Record<string, unknown>): void {}
  warn(_message: string, _meta?: Record<string, unknown>): void {}
  error(_message: string, _meta?: Record<string, unknown>): void {}
}

/**
 * Configuration manager for the eGenome cache library
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: EGenomeCacheConfig;

  constructor(initialConfig: EGenomeCacheConfig = {}) {
    this.config = this.mergeWithDefaults(initialConfig);
  }

  /**
   * Gets the singleton instance of ConfigManager
   */
  static getInstance(initialConfig?: EGenomeCacheConfig): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager(initialConfig);
    }
    return ConfigManager.instance;
  }

  /**
   * Gets the current configuration
   */
  getConfig(): EGenomeCacheConfig {
    return { ...this.config };
  }

  /**
   * Updates the configuration
   */
  updateConfig(updates: Partial<EGenomeCacheConfig>): void {
    this.config = this.mergeWithDefaults({ ...this.config, ...updates });
  }

  /**
   * Gets a specific configuration value with fallback to default
   */
  get<K extends keyof EGenomeCacheConfig>(key: K): EGenomeCacheConfig[K] {
    return this.config[key];
  }

  /**
   * Sets a specific configuration value
   */
  set<K extends keyof EGenomeCacheConfig>(key: K, value: EGenomeCacheConfig[K]): void {
    this.config[key] = value;
  }

  /**
   * Resets configuration to defaults
   */
  reset(): void {
    this.config = this.mergeWithDefaults({});
  }

  /**
   * Merges user config with defaults
   */
  private mergeWithDefaults(userConfig: EGenomeCacheConfig): EGenomeCacheConfig {
    const logger: Logger =
      userConfig.logger || (userConfig.debug ? new ConsoleLogger(true) : new NoOpLogger());

    return {
      ...DEFAULT_CONFIG,
      ...userConfig,
      logger,
      serialization: {
        ...DEFAULT_CONFIG.serialization,
        ...userConfig.serialization,
      },
      stores: {
        memory: {
          ...DEFAULT_CONFIG.stores.memory,
          ...userConfig.stores?.memory,
        },
        redis: {
          ...DEFAULT_CONFIG.stores.redis,
          ...userConfig.stores?.redis,
        },
      },
    };
  }
}

/**
 * Creates a new configuration instance (not singleton)
 */
export function createConfig(config: EGenomeCacheConfig = {}): ConfigManager {
  // Create a new instance by temporarily clearing the singleton
  const originalInstance: ConfigManager = (ConfigManager as any).instance;
  (ConfigManager as any).instance = undefined;
  const newInstance: ConfigManager = ConfigManager.getInstance(config);
  (ConfigManager as any).instance = originalInstance;
  return newInstance;
}

/**
 * Gets the global configuration instance
 */
export function getGlobalConfig(): ConfigManager {
  return ConfigManager.getInstance();
}
