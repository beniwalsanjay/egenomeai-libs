/**
 * @file AWS IoC Container
 * Main dependency injection container for AWS package
 */

import 'reflect-metadata';
import { Container } from 'inversify';
import { awsBindings } from './config';

/**
 * Default container with all bindings loaded
 */
export const container = new Container({ defaultScope: 'Singleton' });
container.load(awsBindings);

/**
 * Create a new container with bindings
 */
export function createAwsContainer(): Container {
  const newContainer = new Container({ defaultScope: 'Singleton' });
  newContainer.load(awsBindings);
  return newContainer;
}

/**
 * Legacy compatibility functions
 */

/**
 * @deprecated Use `container` export directly instead
 * Get or create the global AWS container
 */
export function getContainer(): Container {
  return container;
}

/**
 * @deprecated Not recommended - use createAwsContainer() for new instances
 * Set custom AWS container
 */
export function setContainer(_container: Container): void {
  console.warn('setContainer is deprecated. Use createAwsContainer() for new instances.');
}

/**
 * @deprecated Not needed with new container pattern
 * Reset the global AWS container
 */
export function resetContainer(): void {
  console.warn('resetContainer is deprecated. Create new container instances instead.');
}

/**
 * @deprecated Not needed with new container pattern
 * Check if container is initialized
 */
export function isContainerInitialized(): boolean {
  return true; // Container is always initialized
}

export default container;
