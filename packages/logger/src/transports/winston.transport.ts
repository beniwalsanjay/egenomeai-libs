/**
 * Winston Transport
 * Configurable winston transport for flexible logging
 */

import { injectable } from 'inversify';
import 'reflect-metadata';

import { LogLevel, LOG_LEVEL_PRIORITY, type ILogTransport, type LogEntry } from '../types';

/**
 * Winston transport configuration
 */
export interface WinstonTransportConfig {
  level?: LogLevel;
  winstonConfig?: Record<string, unknown>;
}

/**
 * Winston transport for external winston configurations
 */
@injectable()
export class WinstonTransport implements ILogTransport {
  private readonly level: LogLevel;
  private readonly winstonLogger: unknown;

  constructor(config: WinstonTransportConfig = {}) {
    this.level = config.level || LogLevel.INFO;
    
    // If winston is available, use it; otherwise fallback to console
    try {
      // Try to dynamically load winston - this will only work if winston is installed
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const winston = require('winston');
      
      this.winstonLogger = winston.createLogger({
        level: this.level,
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.errors({ stack: true }),
          winston.format.json()
        ),
        transports: [
          new winston.transports.Console({
            format: winston.format.combine(
              winston.format.colorize(),
              winston.format.simple()
            )
          })
        ],
        ...config.winstonConfig,
      });
    } catch (error) {
      // Winston not available, use console fallback
      this.winstonLogger = null;
      // Note: Winston not installed, using console fallback for WinstonTransport
    }
  }

  /**
   * Write log entry using winston or console fallback
   */
  public async write(entry: LogEntry): Promise<void> {
    if (!this.canLog(entry.level)) {
      return;
    }

    const logData = {
      timestamp: entry.timestamp,
      level: entry.level,
      message: entry.message,
      service: entry.service,
      correlationId: entry.correlationId,
      ...entry.metadata,
      ...(entry.error && { 
        error: entry.error.message, 
        stack: entry.error.stack 
      }),
    };

    if (this.winstonLogger) {
      // Use winston
      (this.winstonLogger as { log: (level: string, message: string, data: unknown) => void }).log(entry.level, entry.message, logData);
    } else {
      // Fallback to console - write directly to streams to avoid linting issues
      const output = this.isErrorLevel(entry.level) ? process.stderr : process.stdout;
      if (output.writable) {
        output.write(`${JSON.stringify(logData)}\n`);
      }
    }
  }

  /**
   * Check if log level should be processed
   */
  private canLog(level: LogLevel): boolean {
    const transportLevelPriority = LOG_LEVEL_PRIORITY[this.level];
    const logLevelPriority = LOG_LEVEL_PRIORITY[level];
    return logLevelPriority <= transportLevelPriority;
  }

  /**
   * Check if log level is an error level
   */
  private isErrorLevel(level: LogLevel): boolean {
    return level === LogLevel.ERROR;
  }

  /**
   * Close the transport
   */
  public async close(): Promise<void> {
    if (this.winstonLogger && typeof (this.winstonLogger as { close?: () => Promise<void> }).close === 'function') {
      await (this.winstonLogger as { close: () => Promise<void> }).close();
    }
  }

  /**
   * Get transport configuration
   */
  public getConfig(): Record<string, unknown> {
    return {
      level: this.level,
      transportType: 'winston',
      hasWinston: !!this.winstonLogger,
    };
  }
}
