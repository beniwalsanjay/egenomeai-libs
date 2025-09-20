import { Container } from 'inversify';
import { databaseContainerModule } from './database.module';

/**
 * Main IoC Container
 */
export default new Container({ defaultScope: 'Singleton' });

/**
 * Configured container with all bindings loaded
 */
export const container = new Container({ defaultScope: 'Singleton' });
container.load(databaseContainerModule);
