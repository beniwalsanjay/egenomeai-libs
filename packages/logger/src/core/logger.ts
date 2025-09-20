/**
 * Clean Logger Implementation
 * Enterprise logger with SOLID principles
 */

import { injectable } from 'inversify';
import 'reflect-metadata';

import {
  LogLevel,
  LOG_LEVEL_PRIORITY,
} from '../types/enums';

import {
  DEFAULT_CONFIG,
} from '../types/constants';

import type {
  ILogger,
  ILogTransport,
  LogEntry,
  LoggerConfig,
} from '../types/core.interfaces';

import type {
  LogMetadata,
  LoggerState,
} from '../types/core.types';

/**
 * Clean logger implementation following SOLID principles
 * Single Responsibility: Handles logging operations
 * Open/Closed: Extensible through transports
 * Liskov Substitution: Implements ILogger interface
 * Interface Segregation: Uses focused interfaces
 * Dependency Inversion: Depends on abstractions (ILogTransport)
 */
@injectable()
export class Logger implements ILogger {
  private readonly config: Required<LoggerConfig>;
  private readonly transports: ILogTransport[];
  private readonly state: LoggerState;

  constructor(
    config: LoggerConfig = {},
    transports: ILogTransport[] = [],
    childMetadata: LogMetadata = {}
  ) {
    this.config = this.createConfig(config);
    this.transports = transports;
    this.state = this.initializeState(childMetadata);
  }

  /**
   * Log error message
   */
  public error(message: string, metadata?: LogMetadata, error?: Error): void {
    this.writeLog(LogLevel.ERROR, message, metadata, error);
  }

  /**
   * Log warning message
   */
  public warn(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.WARN, message, metadata);
  }

  /**
   * Log info message
   */
  public info(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.INFO, message, metadata);
  }

  /**
   * Log HTTP message
   */
  public http(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.HTTP, message, metadata);
  }

  /**
   * Log verbose message
   */
  public verbose(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.VERBOSE, message, metadata);
  }

  /**
   * Log debug message
   */
  public debug(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.DEBUG, message, metadata);
  }

  /**
   * Log silly message
   */
  public silly(message: string, metadata?: LogMetadata): void {
    this.writeLog(LogLevel.SILLY, message, metadata);
  }

  /**
   * Create child logger with additional context
   */
  public child(metadata: LogMetadata): ILogger {
    const combinedMetadata = {
      ...this.state.defaultMetadata,
      ...metadata,
    };
    
    return new Logger(this.config, this.transports, combinedMetadata);
  }

  /**
   * Set correlation ID for request tracking
   */
  public setCorrelationId(correlationId: string): void {
    this.state.correlationId = correlationId;
  }

  /**
   * Clear correlation ID
   */
  public clearCorrelationId(): void {
    this.state.correlationId = undefined;
  }

  /**
   * Get current correlation ID
   */
  public getCorrelationId(): string | undefined {
    return this.state.correlationId;
  }


  /**
   * Get internal errors for debugging
   */
  public getInternalErrors(): Array<{ timestamp: Date; error: string; stack?: string }> {
    return [...this.state.internalErrors];
  }

  /**
   * Clear internal error history
   */
  public clearInternalErrors(): void {
    this.state.internalErrors.length = 0;
  }

  /**
   * Close logger and cleanup resources
   */
  public async close(): Promise<void> {
    this.state.active = false;
    
    await Promise.all(
      this.transports.map(async (transport) => {
        try {
          if (transport.close) {
            await transport.close();
          }
        } catch (error) {
          this.storeInternalError('Transport close failed', error instanceof Error ? error : new Error(String(error)));
        }
      })
    );
  }

  /**
   * Core logging method
   */
  private writeLog(level: LogLevel, message: string, metadata?: LogMetadata, error?: Error): void {
    if (!this.shouldLog(level)) {
      return;
    }

    try {
      const entry = this.createLogEntry(level, message, metadata, error);
      this.processLogEntry(entry);
    } catch (logError) {
      this.storeInternalError('Failed to process log entry', logError instanceof Error ? logError : new Error(String(logError)));
    }
  }

  /**
   * Check if log level should be processed
   */
  private shouldLog(level: LogLevel): boolean {
    if (this.config.silent || !this.state.active) {
      return false;
    }

    const currentPriority = LOG_LEVEL_PRIORITY[this.config.level];
    const messagePriority = LOG_LEVEL_PRIORITY[level];
    
    return messagePriority <= currentPriority;
  }

  /**
   * Create log entry (highly optimized for performance)
   */
  private createLogEntry(level: LogLevel, message: string, metadata?: LogMetadata, error?: Error): LogEntry {
    // Early return for simple case with no metadata
    if (!metadata && 
        Object.keys(this.config.defaultMetadata).length === 0 && 
        Object.keys(this.state.defaultMetadata).length === 0) {
      return {
        timestamp: new Date(),
        level,
        message,
        service: this.config.service,
        correlationId: this.state.correlationId,
        metadata: undefined,
        error,
        stack: error?.stack,
      };
    }

    // Only create combined metadata when needed
    const combinedMetadata: LogMetadata = {};
    
    // Use Object.assign for best performance
    if (Object.keys(this.config.defaultMetadata).length > 0) {
      Object.assign(combinedMetadata, this.config.defaultMetadata);
    }
    if (Object.keys(this.state.defaultMetadata).length > 0) {
      Object.assign(combinedMetadata, this.state.defaultMetadata);
    }
    if (metadata) {
      Object.assign(combinedMetadata, metadata);
    }

    return {
      timestamp: new Date(),
      level,
      message,
      service: this.config.service,
      correlationId: this.state.correlationId,
      metadata: combinedMetadata,
      error,
      stack: error?.stack,
    };
  }

  /**
   * Process log entry through transports (highly optimized async)
   */
  private processLogEntry(entry: LogEntry): void {
    // Fast path for no transports
    if (this.transports.length === 0) {
      // Optimized console fallback
      try {
        if (process.stdout.writable) {
          process.stdout.write(`${JSON.stringify(entry)}\n`);
        }
      } catch {
        // Silently ignore console errors for robustness
      }
      return;
    }

    // Use setImmediate for true non-blocking behavior
    setImmediate(() => {
      // Process transports without creating unnecessary promises
      for (const transport of this.transports) {
        try {
          const result = transport.write(entry);
          // Only await if it's actually a promise
          if (result instanceof Promise) {
            result.catch((error) => {
              // Only store errors if logger is active to prevent shutdown issues
              if (this.state.active) {
                this.storeInternalError('Transport write failed', error instanceof Error ? error : new Error(String(error)));
              }
            });
          }
        } catch (error) {
          // Synchronous error handling
          if (this.state.active) {
            this.storeInternalError('Transport write failed', error instanceof Error ? error : new Error(String(error)));
          }
        }
      }
    });
  }

  /**
   * Store internal error for debugging (memory-optimized)
   */
  private storeInternalError(message: string, error: Error): void {
    // Use bounded buffer with efficient memory management
    const MAX_ERRORS = 50; // Reduced from 100 for better memory usage
    
    // Pre-allocate error object to avoid repeated allocations
    const errorRecord = {
      timestamp: new Date(),
      error: `${message}: ${error.message}`,
      stack: error.stack,
    };
    
    this.state.internalErrors.push(errorRecord);

    // More efficient cleanup - remove multiple old errors at once
    if (this.state.internalErrors.length > MAX_ERRORS) {
      this.state.internalErrors.splice(0, this.state.internalErrors.length - MAX_ERRORS);
    }
  }

  /**
   * Create configuration with defaults
   */
  private createConfig(config: LoggerConfig): Required<LoggerConfig> {
    return {
      level: config.level ?? LogLevel.INFO,
      service: config.service ?? DEFAULT_CONFIG.SERVICE,
      version: config.version ?? '1.0.0',
      environment: config.environment ?? DEFAULT_CONFIG.ENVIRONMENT,
      defaultMetadata: config.defaultMetadata ?? {},
      transports: config.transports ?? [],
      enableCorrelation: config.enableCorrelation ?? true,
      silent: config.silent ?? false,
      exitOnError: config.exitOnError ?? false,
    };
  }

  /**
   * Initialize logger state
   */
  private initializeState(childMetadata: LogMetadata): LoggerState {
    return {
      active: true,
      correlationId: undefined,
      defaultMetadata: childMetadata,
      internalErrors: [],
    };
  }
}