/**
 * @file Kafka IoC Container
 * Main dependency injection container for Kafka package
 */

import 'reflect-metadata';
import { Container } from 'inversify';
import { kafkaBindings } from './config';

/**
 * Default container with all bindings loaded
 */
export const container = new Container({ defaultScope: 'Singleton' });
container.load(kafkaBindings);

/**
 * Create a new container with bindings
 */
export function createKafkaContainer(): Container {
  const newContainer = new Container({ defaultScope: 'Singleton' });
  newContainer.load(kafkaBindings);
  return newContainer;
}

/**
 * Create a child container with additional bindings
 */
// export function createChildContainer(parent?: Container): Container {
//   const parentContainer = parent || container;
//   return parentContainer.createChild();
// }

export default container;
