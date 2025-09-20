/**
 * Clean Logger Factory Implementation
 * Factory pattern following SOLID principles
 */

import { injectable } from 'inversify';
import 'reflect-metadata';

import { LogLevel, TransportType, LogFormat } from '../types/enums';
import type {
  ILogger,
  ILoggerFactory,
  ILogTransport,
  LoggerConfig,
  TransportConfig,
} from '../types/core.interfaces';

import { Logger } from './logger';
import { ConsoleTransport } from '../transports/console.transport';
import { WinstonTransport } from '../transports/winston.transport';

/**
 * Clean logger factory following Single Responsibility Principle
 * Responsible only for creating and configuring logger instances
 */
@injectable()
export class LoggerFactory implements ILoggerFactory {
  private static defaultLogger?: ILogger;
  private readonly activeLoggers: WeakSet<ILogger> = new WeakSet();
  private readonly loggerCleanup: Map<ILogger, () => void> = new Map();

  /**
   * Create logger instance
   */
  public createLogger(config: LoggerConfig = {}): ILogger {
    const transports = this.createTransports(config.transports || []);
    const logger = new Logger(config, transports);
    
    this.activeLoggers.add(logger);
    
    // Set up cleanup function for memory management
    const cleanup = (): void => {
      this.loggerCleanup.delete(logger);
    };
    this.loggerCleanup.set(logger, cleanup);
    
    return logger;
  }

  /**
   * Create service-specific logger
   */
  public createServiceLogger(serviceName: string, config: Partial<LoggerConfig> = {}): ILogger {
    const serviceConfig: LoggerConfig = {
      service: serviceName,
      ...config,
    };
    
    return this.createLogger(serviceConfig);
  }

  /**
   * Create request-scoped logger
   */
  public createRequestLogger(correlationId: string, config: Partial<LoggerConfig> = {}): ILogger {
    const logger = this.createLogger(config);
    logger.setCorrelationId(correlationId);
    return logger;
  }

  /**
   * Get default logger instance
   */
  public getDefaultLogger(): ILogger {
    if (!LoggerFactory.defaultLogger) {
      LoggerFactory.defaultLogger = this.createLogger({
        level: LogLevel.INFO,
        service: 'default',
        transports: [{
          type: TransportType.CONSOLE,
          format: LogFormat.SIMPLE,
          colorize: true,
        }],
      });
    }
    
    return LoggerFactory.defaultLogger;
  }

  /**
   * Configure default logger
   */
  public configureDefault(config: LoggerConfig): void {
    LoggerFactory.defaultLogger = this.createLogger(config);
  }

  /**
   * Close all active loggers
   */
  public async closeAll(): Promise<void> {
    const closePromises = Array.from(this.loggerCleanup.keys()).map(async (logger) => {
      try {
        await logger.close();
        // Call cleanup function
        const cleanup = this.loggerCleanup.get(logger);
        if (cleanup) {
          cleanup();
        }
      } catch (error) {
        // Log internal error but don't throw - write directly to stderr
        process.stderr.write(`Failed to close logger: ${error instanceof Error ? error.message : String(error)}\n`);
      }
    });

    await Promise.all(closePromises);
    this.loggerCleanup.clear();
    LoggerFactory.defaultLogger = undefined;
  }

  /**
   * Create transports based on configuration
   */
  private createTransports(configs: TransportConfig[]): ILogTransport[] {
    return configs.map((config) => this.createTransport(config)).filter(Boolean) as ILogTransport[];
  }

  /**
   * Parse file size string to bytes
   */
  private parseFileSize(size: string): number {
    const matches = size.match(/^(\d+)(B|KB|MB|GB)?$/i);
    if (!matches) return 10 * 1024 * 1024; // Default 10MB
    
    const value = parseInt(matches[1], 10);
    const unit = (matches[2] || 'B').toUpperCase();
    
    switch (unit) {
      case 'GB': return value * 1024 * 1024 * 1024;
      case 'MB': return value * 1024 * 1024;
      case 'KB': return value * 1024;
      default: return value;
    }
  }

  /**
   * Parse max files string to number
   */
  private parseMaxFiles(files: string): number {
    const num = parseInt(files, 10);
    return isNaN(num) ? 5 : num;
  }

  /**
   * Create individual transport
   */
  private createTransport(config: TransportConfig): ILogTransport | null {
    try {
      switch (config.type) {
        case TransportType.CONSOLE:
        case 'console':
          return new ConsoleTransport(
            config.level || LogLevel.INFO,
            config.colorize ?? true
          );

        case TransportType.WINSTON:
        case 'winston':
          return new WinstonTransport({
            level: config.level || LogLevel.INFO,
            winstonConfig: config.options || {},
          });

        case 'custom':
          // Handle custom transport through options
          if (config.options?.transportClass) {
            const TransportClass = config.options.transportClass as new (...args: unknown[]) => ILogTransport;
            return new TransportClass(config.options);
          }
          return null;

        default:
          // Unknown transport type - log to stderr
          process.stderr.write(`Unknown transport type: ${config.type}\n`);
          return null;
      }
    } catch (error) {
      // Failed to create transport - log to stderr
      process.stderr.write(`Failed to create transport ${config.type}: ${error instanceof Error ? error.message : String(error)}\n`);
      return null;
    }
  }
}