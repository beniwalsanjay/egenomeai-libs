/**
 * @file Logger Module
 * 
 * Consolidated ContainerModule for logger package that can be imported
 * and loaded directly with all bindings intact for distributed systems.
 */

import { ContainerModule, type interfaces } from 'inversify';
import { LOGGER_TYPES, SERVICE_TYPES, TRANSPORT_TYPES } from './types';
import { Logger } from '../core/logger';
import { LoggerFactory } from '../core/logger.factory';
import { ConsoleTransport } from '../transports/console.transport';
import { WinstonTransport } from '../transports/winston.transport';
import { ErrorHandler } from '../errors/handlers/error-handler';
import type { 
  ILogger, 
  ILoggerFactory, 
  ILogTransport
} from '../types';
import type { IErrorHandler } from '../errors';

/**
 * Logger module with all bindings
 */
export const loggerContainerModule = new ContainerModule((bind: interfaces.Bind) => {
  // Core logger bindings
  bind<ILogger>(LOGGER_TYPES.ILogger).to(Logger).inSingletonScope();
  bind<Logger>(LOGGER_TYPES.Logger).to(Logger).inSingletonScope();
  
  // Logger factory bindings
  bind<ILoggerFactory>(LOGGER_TYPES.ILoggerFactory).to(LoggerFactory).inSingletonScope();
  bind<LoggerFactory>(LOGGER_TYPES.LoggerFactory).to(LoggerFactory).inSingletonScope();


  // Transport bindings
  bind<ILogTransport>(TRANSPORT_TYPES.ILogTransport).to(ConsoleTransport).inSingletonScope();
  bind<ConsoleTransport>(TRANSPORT_TYPES.ConsoleTransport).to(ConsoleTransport).inSingletonScope();
  bind<WinstonTransport>(TRANSPORT_TYPES.WinstonTransport).to(WinstonTransport).inSingletonScope();
  
  // Error handler bindings
  bind<IErrorHandler>(SERVICE_TYPES.IErrorHandler).to(ErrorHandler).inSingletonScope();
  bind<ErrorHandler>(SERVICE_TYPES.ErrorHandler).to(ErrorHandler).inSingletonScope();
});
