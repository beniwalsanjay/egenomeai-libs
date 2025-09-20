/**
 * @file Kafka Logger Utilities
 * Logger implementations for Kafka package
 */

import type { KafkaLogger } from '../types/kafka.types';
import { LogLevel } from '../enums/kafka.enums';

/**
 * Console logger implementation
 */
export class ConsoleKafkaLogger implements KafkaLogger {
  constructor(private logLevel: LogLevel = LogLevel.INFO) {}

  debug(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug('[KAFKA DEBUG]', message, meta || '');
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info('[KAFKA INFO]', message, meta || '');
    }
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn('[KAFKA WARN]', message, meta || '');
    }
  }

  error(message: string, error?: Error, meta?: Record<string, unknown>): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error('[KAFKA ERROR]', message, error || '', meta || '');
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const levelOrder = {
      [LogLevel.ERROR]: 0,
      [LogLevel.WARN]: 1,
      [LogLevel.INFO]: 2,
      [LogLevel.DEBUG]: 3,
    };

    return levelOrder[level] <= levelOrder[this.logLevel];
  }

  setLevel(level: LogLevel): void {
    this.logLevel = level;
  }
}

/**
 * No-op logger implementation for testing
 */
export class NoOpKafkaLogger implements KafkaLogger {
  debug(_message: string, _meta?: Record<string, unknown>): void {
    // No operation
  }

  info(_message: string, _meta?: Record<string, unknown>): void {
    // No operation
  }

  warn(_message: string, _meta?: Record<string, unknown>): void {
    // No operation
  }

  error(_message: string, _error?: Error, _meta?: Record<string, unknown>): void {
    // No operation
  }
}

/**
 * Logger factory
 */
export class KafkaLoggerFactory {
  /**
   * Create a console logger
   */
  static createConsoleLogger(level: LogLevel = LogLevel.INFO): KafkaLogger {
    return new ConsoleKafkaLogger(level);
  }

  /**
   * Create a no-op logger
   */
  static createNoOpLogger(): KafkaLogger {
    return new NoOpKafkaLogger();
  }

  /**
   * Create logger from environment
   */
  static createFromEnvironment(): KafkaLogger {
    const logLevel = (process.env.KAFKA_LOG_LEVEL as LogLevel) || LogLevel.INFO;
    return new ConsoleKafkaLogger(logLevel);
  }
}

/**
 * Default logger instance
 */
export const defaultLogger = KafkaLoggerFactory.createFromEnvironment();
