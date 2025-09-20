/**
 * Clean Logger Package Index
 * Enterprise-level logging with clean architecture
 */

// Core exports - clean and essential
export type {
  ILogger,
  ILoggerFactory,
  ILogTransport,
  LoggerConfig,
  TransportConfig,
  LogEntry,
  LogMetadata,
} from './types';

export {
  LogLevel,
  TransportType,
  LogFormat,
  DEFAULT_CONFIG,
} from './types';

// Core implementations
export { Logger } from './core/logger';
export { LoggerFactory } from './core/logger.factory';

// Import for internal use
import { LoggerFactory } from './core/logger.factory';
import { LogLevel, TransportType, LogFormat } from './types/enums';
import type { ILogger, LoggerConfig } from './types/core.interfaces';

// Transports - clean and minimal
export { ConsoleTransport } from './transports/console.transport';
export { WinstonTransport } from './transports/winston.transport';


// Error handling system
export * from './errors';

// Clean Dependency Injection
export * from './inversify';

/**
 * Clean factory functions
 */
let globalFactory: LoggerFactory | undefined;

/**
 * Get global logger factory
 */
export function getLoggerFactory(): LoggerFactory {
  if (!globalFactory) {
    globalFactory = new LoggerFactory();
  }
  return globalFactory;
}

/**
 * Get default logger
 */
export function getDefaultLogger(): ILogger {
  return getLoggerFactory().getDefaultLogger();
}

/**
 * Create logger instance
 */
export function createLogger(config: LoggerConfig = {}): ILogger {
  return getLoggerFactory().createLogger(config);
}

/**
 * Create service logger
 */
export function createServiceLogger(serviceName: string, config: Partial<LoggerConfig> = {}): ILogger {
  return getLoggerFactory().createServiceLogger(serviceName, config);
}

/**
 * Quick development setup
 */
export function setupDevelopmentLogging(serviceName = 'dev-service'): ILogger {
  return createLogger({
    level: LogLevel.DEBUG,
    service: serviceName,
    environment: 'development',
    transports: [{
      type: TransportType.CONSOLE,
      level: LogLevel.DEBUG,
      format: LogFormat.SIMPLE,
      colorize: true,
    }],
  });
}

/**
 * Quick production setup
 */
export function setupProductionLogging(serviceName: string): ILogger {
  return createLogger({
    level: LogLevel.INFO,
    service: serviceName,
    environment: 'production',
    transports: [
      {
        type: TransportType.CONSOLE,
        level: LogLevel.ERROR,
        format: LogFormat.JSON,
        colorize: false,
      },
      {
        type: TransportType.WINSTON,
        level: LogLevel.INFO,
        format: LogFormat.JSON,
        options: {
          transports: [
            {
              type: TransportType.CONSOLE,
              level: LogLevel.INFO,
              format: LogFormat.JSON,
              colorize: false
            },
          ],
        },
      },
    ],
  });
}

/**
 * Cleanup resources
 */
export async function cleanup(): Promise<void> {
  if (globalFactory) {
    await globalFactory.closeAll();
    globalFactory = undefined;
  }
}

// Process cleanup
if (typeof process !== 'undefined') {
  const handleShutdown = (): void => {
    cleanup().then(() => process.exit(0));
  };
  
  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);
}