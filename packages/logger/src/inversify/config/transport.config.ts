import { ContainerModule, type interfaces } from 'inversify';
import { TRANSPORT_TYPES } from '../types/logger.types';
import { ConsoleTransport } from '../../transports/console.transport';
import { WinstonTransport } from '../../transports/winston.transport';
import type { ILogTransport } from '../../types/core.interfaces';

/**
 * Transport service bindings
 */
export const transportBindings = new ContainerModule((bind: interfaces.Bind) => {
  // Transport bindings
  bind<ILogTransport>(TRANSPORT_TYPES.ILogTransport).to(ConsoleTransport).inSingletonScope();
  bind<ConsoleTransport>(TRANSPORT_TYPES.ConsoleTransport).to(ConsoleTransport).inSingletonScope();
  bind<WinstonTransport>(TRANSPORT_TYPES.WinstonTransport).to(WinstonTransport).inSingletonScope();
});
