/**
 * Logger Constants
 * All constant values used throughout the logger system
 */

/**
 * Default logger configuration values
 */
export const DEFAULT_CONFIG = {
  LEVEL: 'info',
  SERVICE: 'unknown-service',
  ENVIRONMENT: 'development',
  MAX_LOG_SIZE: '10MB',
  MAX_FILES: '5',
  CORRELATION_ID_HEADER: 'x-correlation-id',
  REQUEST_ID_HEADER: 'x-request-id',
} as const;

/**
 * Error handling constants
 */
export const ERROR_CONFIG = {
  MAX_STACK_TRACE_LENGTH: 2000,
  MAX_ERROR_MESSAGE_LENGTH: 500,
  MAX_CONTEXT_SIZE: 1024 * 10, // 10KB
  DEFAULT_RETRY_ATTEMPTS: 3,
  DEFAULT_RETRY_DELAY: 1000,
} as const;

/**
 * Transport constants
 */
export const TRANSPORT_CONFIG = {
  CONSOLE: {
    DEFAULT_COLORIZE: true,
    MAX_MESSAGE_LENGTH: 1000,
  },
  FILE: {
    DEFAULT_MAX_SIZE: '10MB',
    DEFAULT_MAX_FILES: '5',
    ROTATION_DATE_PATTERN: 'YYYY-MM-DD',
  },
  WINSTON: {
    DEFAULT_FORMAT: 'json',
    MAX_FILE_SIZE: '50MB',
  },
} as const;
