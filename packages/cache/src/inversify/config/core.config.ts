import { ContainerModule, type interfaces } from 'inversify';
import { CONFIG_TYPES } from '../types/config.types';
import { ConfigManager, ConsoleLogger, NoOpLogger, type Logger } from '../../core/config';

export const configBindings = new ContainerModule((bind: interfaces.Bind) => {
  bind<ConfigManager>(CONFIG_TYPES.ConfigManager).to(ConfigManager).inSingletonScope();

  bind<Logger>(CONFIG_TYPES.Logger)
    .toDynamicValue((context: interfaces.Context) => {
      const config = context.container.get<ConfigManager>(CONFIG_TYPES.ConfigManager);
      const isDebug = config.get('debug') || false;
      return isDebug ? new ConsoleLogger(true) : new NoOpLogger();
    })
    .inSingletonScope();
});
