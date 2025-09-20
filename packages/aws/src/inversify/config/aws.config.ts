/**
 * @file AWS Core Service Bindings
 * Container bindings for core AWS services following the modular pattern
 */

import { ContainerModule } from 'inversify';
import { AWS_TYPES, SERVICE_TYPES, FACTORY_TYPES } from '../types/aws.types';
import type { IAwsWrapper, IServiceRegistry } from '../../interfaces';
import { AwsWrapper, ServiceRegistry } from '../../core';
import type { IS3Service } from '../../types';
import { S3Service, S3ServiceFactory } from '../../services';

/**
 * AWS core bindings module
 */
export const awsBindings = new ContainerModule((bind) => {
  // Core services
  bind<IServiceRegistry>(AWS_TYPES.IServiceRegistry).to(ServiceRegistry).inSingletonScope();
  bind<ServiceRegistry>(AWS_TYPES.ServiceRegistry).to(ServiceRegistry).inSingletonScope();
  
  bind<IAwsWrapper>(AWS_TYPES.IAwsWrapper).to(AwsWrapper).inSingletonScope();
  bind<AwsWrapper>(AWS_TYPES.AwsWrapper).to(AwsWrapper).inSingletonScope();

  // S3 Service
  bind<IS3Service>(SERVICE_TYPES.IS3Service).to(S3Service).inSingletonScope();
  bind<S3Service>(SERVICE_TYPES.S3Service).to(S3Service).inSingletonScope();
  
  // S3 Factory
  bind<S3ServiceFactory>(FACTORY_TYPES.S3ServiceFactory).to(S3ServiceFactory).inSingletonScope();
});
