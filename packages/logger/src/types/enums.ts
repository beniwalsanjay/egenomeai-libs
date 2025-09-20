/**
 * Logger Enums
 * Clean enum definitions for type safety
 */

/**
 * Log level enumeration following RFC 5424 standard
 */
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  HTTP = 'http',
  VERBOSE = 'verbose',
  DEBUG = 'debug',
  SILLY = 'silly',
}

/**
 * Log level priorities for filtering
 */
export const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  [LogLevel.ERROR]: 0,
  [LogLevel.WARN]: 1,
  [LogLevel.INFO]: 2,
  [LogLevel.HTTP]: 3,
  [LogLevel.VERBOSE]: 4,
  [LogLevel.DEBUG]: 5,
  [LogLevel.SILLY]: 6,
};

/**
 * Transport type enumeration
 */
export enum TransportType {
  CONSOLE = 'console',
  WINSTON = 'winston',
  CUSTOM = 'custom',
}

/**
 * Log format enumeration
 */
export enum LogFormat {
  JSON = 'json',
  SIMPLE = 'simple',
  COMBINED = 'combined',
  CUSTOM = 'custom',
}


/**
 * Sort order enumeration
 */
export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}
