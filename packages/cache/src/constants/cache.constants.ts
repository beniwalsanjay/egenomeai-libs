/**
 * Default configuration constants (production-optimized)
 */
export const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const DEFAULT_MAX_ITEMS = 10000; // Increased for better performance
export const DEFAULT_MAX_MEMORY_BYTES = 128 * 1024 * 1024; // 128MB - more reasonable for production
export const DEFAULT_CLEANUP_INTERVAL_MS = 60 * 1000; // 60 seconds - less frequent cleanup

/**
 * Redis configuration constants
 */
export const DEFAULT_REDIS_PORT = 6379;
export const DEFAULT_REDIS_HOST = 'localhost';
export const DEFAULT_REDIS_KEY_PREFIX = 'cache:';

/**
 * Multi-tier configuration constants
 */
export const DEFAULT_L1_TTL_MS = 2 * 60 * 1000; // 2 minutes
export const DEFAULT_L2_TTL_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Retry configuration constants
 */
export const DEFAULT_MAX_RETRIES = 3;
export const DEFAULT_RETRY_DELAY_MS = 1000;

/**
 * Statistics constants
 */
export const STATS_WINDOW_SIZE = 1000;
export const STATS_CLEANUP_THRESHOLD = 10000;
