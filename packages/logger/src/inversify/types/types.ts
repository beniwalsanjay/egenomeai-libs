/**
 * Core DI Type Definitions
 */

import type { ILogger, ILoggerFactory, ILogTransport } from '../../types/core.interfaces';

/**
 * Interface for logger dependency injection container
 */
export interface ILoggerContainer {
  /**
   * Get logger instance
   */
  getLogger(serviceName?: string): ILogger;
  
  /**
   * Get logger factory
   */
  getLoggerFactory(): ILoggerFactory;
  
  
  /**
   * Register transport
   */
  registerTransport<T extends ILogTransport>(
    identifier: symbol, 
    transport: new (...args: unknown[]) => T
  ): void;
  
  /**
   * Get transport by identifier
   */
  getTransport<T extends ILogTransport>(identifier: symbol): T;
}

/**
 * Interface for DI configuration
 */
export interface DIConfiguration {
  /** Enable dependency injection */
  enableDI: boolean;
  /** Singleton instances */
  singletons: boolean;
  /** Auto-bind decorators */
  autoBindDecorator: boolean;
}

/**
 * Type for injectable logger service
 */
export type InjectableLoggerService = ILogger & {
  readonly serviceId: string;
  readonly containerBound: boolean;
};


