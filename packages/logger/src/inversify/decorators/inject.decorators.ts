/**
 * Clean DI Decorators
 * Type-safe injection decorators
 */

import { inject } from 'inversify';
import { LOGGER_TYPES, SERVICE_TYPES } from '../types/logger.types';

/**
 * Decorator for injecting logger service
 */
export function InjectLogger(serviceName?: string): ParameterDecorator {
  return inject(serviceName ? `Logger:${serviceName}` : LOGGER_TYPES.Logger);
}

/**
 * Decorator for injecting logger factory
 */
export function InjectLoggerFactory(): ParameterDecorator {
  return inject(LOGGER_TYPES.LoggerFactory);
}


/**
 * Decorator for injecting error handler
 */
export function InjectErrorHandler(): ParameterDecorator {
  return inject(SERVICE_TYPES.ErrorHandler);
}
