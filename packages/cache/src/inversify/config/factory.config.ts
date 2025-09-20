import { ContainerModule, type interfaces } from 'inversify';
import { FACTORY_TYPES } from '../types';
import { StoreFactory, type IStoreFactory } from '../../services/store-factory';

/**
 * Factory service bindings
 */
export const factoryBindings = new ContainerModule((bind: interfaces.Bind) => {
  // Factory type bindings
  bind<IStoreFactory>(FACTORY_TYPES.IStoreFactory).to(StoreFactory).inSingletonScope();
  bind<StoreFactory>(FACTORY_TYPES.StoreFactory).to(StoreFactory).inSingletonScope();
});
