/**
 * @file Cache Module
 * 
 * Consolidated ContainerModule for cache package that can be imported
 * and loaded directly with all bindings intact for distributed systems.
 */

import { ContainerModule, type interfaces } from 'inversify';
import { CACHE_TYPES, CONFIG_TYPES, FACTORY_TYPES } from './types';
import { CacheItemService, type ICacheService } from '../services/cache-item.service';
import { ConfigManager, ConsoleLogger, NoOpLogger, type Logger } from '../core/config';
import { StoreFactory, type IStoreFactory } from '../services/store-factory';

/**
 * Cache module with all bindings
 */
export const cacheContainerModule = new ContainerModule((bind: interfaces.Bind) => {
  // Core config bindings
  bind<ConfigManager>(CONFIG_TYPES.ConfigManager).to(ConfigManager).inSingletonScope();

  bind<Logger>(CONFIG_TYPES.Logger)
    .toDynamicValue((context: interfaces.Context) => {
      const config = context.container.get<ConfigManager>(CONFIG_TYPES.ConfigManager);
      const isDebug = config.get('debug') || false;
      return isDebug ? new ConsoleLogger(true) : new NoOpLogger();
    })
    .inSingletonScope();

  // Cache service bindings
  bind<ICacheService>(CACHE_TYPES.ICacheService).to(CacheItemService).inSingletonScope();
  bind<CacheItemService>(CACHE_TYPES.CacheService).to(CacheItemService).inSingletonScope();
  bind<CacheItemService>(CACHE_TYPES.CacheItemService).to(CacheItemService).inSingletonScope();

  // Factory type bindings
  bind<IStoreFactory>(FACTORY_TYPES.IStoreFactory).to(StoreFactory).inSingletonScope();
  bind<StoreFactory>(FACTORY_TYPES.StoreFactory).to(StoreFactory).inSingletonScope();
});
