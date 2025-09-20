import { ContainerModule, type interfaces } from 'inversify';
import { LOGGER_TYPES } from '../types/logger.types';
import { Logger } from '../../core/logger';
import { LoggerFactory } from '../../core/logger.factory';
import type { ILogger, ILoggerFactory } from '../../types/core.interfaces';

/**
 * Logger service bindings
 */
export const loggerBindings = new ContainerModule((bind: interfaces.Bind) => {
  // Core logger bindings
  bind<ILogger>(LOGGER_TYPES.ILogger).to(Logger).inSingletonScope();
  bind<Logger>(LOGGER_TYPES.Logger).to(Logger).inSingletonScope();
  
  // Logger factory bindings
  bind<ILoggerFactory>(LOGGER_TYPES.ILoggerFactory).to(LoggerFactory).inSingletonScope();
  bind<LoggerFactory>(LOGGER_TYPES.LoggerFactory).to(LoggerFactory).inSingletonScope();
});
