/**
 * Core Logger Interfaces
 * Essential interfaces for logger functionality
 */

import type { LogLevel, LogFormat, TransportType } from './enums';
import type { LogMetadata } from './core.types';

/**
 * Core logger interface
 */
export interface ILogger {
  /**
   * Log an error message
   */
  error(message: string, metadata?: LogMetadata, error?: Error): void;

  /**
   * Log a warning message
   */
  warn(message: string, metadata?: LogMetadata): void;

  /**
   * Log an info message
   */
  info(message: string, metadata?: LogMetadata): void;

  /**
   * Log an HTTP message
   */
  http(message: string, metadata?: LogMetadata): void;

  /**
   * Log a verbose message
   */
  verbose(message: string, metadata?: LogMetadata): void;

  /**
   * Log a debug message
   */
  debug(message: string, metadata?: LogMetadata): void;

  /**
   * Log a silly level message
   */
  silly(message: string, metadata?: LogMetadata): void;

  /**
   * Create a child logger with additional context
   */
  child(metadata: LogMetadata): ILogger;

  /**
   * Set correlation ID for request tracking
   */
  setCorrelationId(correlationId: string): void;

  /**
   * Clear correlation ID
   */
  clearCorrelationId(): void;

  /**
   * Get current correlation ID
   */
  getCorrelationId(): string | undefined;

  /**
   * Get internal errors (for debugging)
   */
  getInternalErrors(): Array<{ timestamp: Date; error: string; stack?: string }>;

  /**
   * Clear internal error history
   */
  clearInternalErrors(): void;

  /**
   * Close logger and cleanup resources
   */
  close(): Promise<void>;
}

/**
 * Logger factory interface
 */
export interface ILoggerFactory {
  /**
   * Create a new logger instance
   */
  createLogger(config?: LoggerConfig): ILogger;

  /**
   * Create a service-specific logger
   */
  createServiceLogger(serviceName: string, config?: Partial<LoggerConfig>): ILogger;

  /**
   * Create a request-scoped logger
   */
  createRequestLogger(correlationId: string, config?: Partial<LoggerConfig>): ILogger;

  /**
   * Get default logger
   */
  getDefaultLogger(): ILogger;

  /**
   * Configure default logger
   */
  configureDefault(config: LoggerConfig): void;

  /**
   * Close all loggers
   */
  closeAll(): Promise<void>;
}

/**
 * Transport interface
 */
export interface ILogTransport {
  /**
   * Write log entry
   */
  write(entry: LogEntry): Promise<void> | void;

  /**
   * Close transport
   */
  close?(): Promise<void> | void;

  /**
   * Get transport configuration
   */
  getConfig?(): Record<string, unknown>;
}

/**
 * Log formatter interface
 */
export interface ILogFormatter {
  /**
   * Format log entry for output
   */
  format(entry: LogEntry): string;
}

/**
 * Logger configuration
 */
export interface LoggerConfig {
  /** Log level */
  level?: LogLevel;
  /** Service name */
  service?: string;
  /** Service version */
  version?: string;
  /** Environment */
  environment?: string;
  /** Default metadata */
  defaultMetadata?: LogMetadata;
  /** Transport configurations */
  transports?: TransportConfig[];
  /** Enable request correlation */
  enableCorrelation?: boolean;
  /** Silent mode */
  silent?: boolean;
  /** Exit on error */
  exitOnError?: boolean;
}

/**
 * Transport configuration
 */
export interface TransportConfig {
  /** Transport type */
  type: TransportType | 'custom';
  /** Log level for this transport */
  level?: LogLevel;
  /** Format */
  format?: LogFormat | string;
  /** Enable colorization */
  colorize?: boolean;
  /** Filename (for file transports) */
  filename?: string;
  /** Max file size */
  maxSize?: string;
  /** Max number of files */
  maxFiles?: string;
  /** Date pattern for rotation */
  datePattern?: string;
  /** Compress rotated files */
  compress?: boolean;
  /** Options for custom transports */
  options?: Record<string, unknown>;
}

/**
 * Log entry structure
 */
export interface LogEntry {
  /** Timestamp */
  timestamp: Date;
  /** Log level */
  level: LogLevel;
  /** Log message */
  message: string;
  /** Service name */
  service?: string;
  /** Correlation ID */
  correlationId?: string;
  /** Additional metadata */
  metadata?: LogMetadata;
  /** Error object (if any) */
  error?: Error;
  /** Stack trace */
  stack?: string;
}

