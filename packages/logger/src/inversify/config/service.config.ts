import { ContainerModule, type interfaces } from 'inversify';
import { SERVICE_TYPES } from '../types/logger.types';
import { ErrorHandler } from '../../errors/handlers';
import type { IErrorHandler } from '../../errors/types';

/**
 * Service bindings (Error handling, etc.)
 */
export const serviceBindings = new ContainerModule((bind: interfaces.Bind) => {
  // Error handler bindings
  bind<IErrorHandler>(SERVICE_TYPES.IErrorHandler).to(ErrorHandler).inSingletonScope();
  bind<ErrorHandler>(SERVICE_TYPES.ErrorHandler).to(ErrorHandler).inSingletonScope();
});
