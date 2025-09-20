import { Container } from 'inversify';
import { configBindings } from './config/core.config';
import { cacheBindings } from './config/cache.config';
import { factoryBindings } from './config/factory.config';

/**
 * Main IoC Container
 */
export default new Container({ defaultScope: 'Singleton' });

/**
 * Configured container with all bindings loaded
 */
export const container = new Container({ defaultScope: 'Singleton' });
container.load(configBindings, cacheBindings, factoryBindings);
