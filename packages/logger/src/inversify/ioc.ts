import { Container } from 'inversify';
import { loggerBindings, transportBindings, serviceBindings } from './config';
// import { loggerContainerModule } from './logger.module';

/**
 * Main IoC Container
 */
// export default new Container({ defaultScope: 'Singleton' });

/**
 * Configured container with all bindings loaded
 */
export const container = new Container({ defaultScope: 'Singleton' });

// Option 1: Load individual bindings (existing pattern)
container.load(loggerBindings, transportBindings, serviceBindings);

// Option 2: Load consolidated module (for distributed systems)
// container.load(loggerContainerModule);
