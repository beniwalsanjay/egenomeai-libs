import { ContainerModule, type interfaces } from 'inversify';
import { CACHE_TYPES } from '../types';
import { CacheItemService, type ICacheService } from '../../services/cache-item.service';

/**
 * Cache service bindings
 */
export const cacheBindings = new ContainerModule((bind: interfaces.Bind) => {
  // Cache service bindings
  bind<ICacheService>(CACHE_TYPES.ICacheService).to(CacheItemService).inSingletonScope();
  bind<CacheItemService>(CACHE_TYPES.CacheService).to(CacheItemService).inSingletonScope();
  bind<CacheItemService>(CACHE_TYPES.CacheItemService).to(CacheItemService).inSingletonScope();
});
