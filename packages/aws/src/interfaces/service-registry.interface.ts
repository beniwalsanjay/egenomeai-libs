import type { AwsServiceType, ServiceRegistryEntry, BaseAwsServiceConfig } from '../types';
import type { IAwsService } from './aws-service.interface';

/**
 * Service registry interface for managing AWS services
 */
export interface IServiceRegistry {
  /**
   * Register a new service
   */
  register(serviceType: AwsServiceType, service: IAwsService, config: BaseAwsServiceConfig): void;
  
  /**
   * Unregister a service
   */
  unregister(serviceType: AwsServiceType): void;
  
  /**
   * Get a service instance
   */
  get<T extends IAwsService>(serviceType: AwsServiceType): T | null;
  
  /**
   * Check if a service is registered
   */
  has(serviceType: AwsServiceType): boolean;
  
  /**
   * Get all registered services
   */
  getAll(): Map<AwsServiceType, ServiceRegistryEntry>;
  
  /**
   * Get service names only
   */
  getServiceNames(): AwsServiceType[];
  
  /**
   * Clear all registered services
   */
  clear(): void;
  
  /**
   * Get service registry entry
   */
  getEntry(serviceType: AwsServiceType): ServiceRegistryEntry | null;
  
  /**
   * Update service initialization status
   */
  updateInitializationStatus(serviceType: AwsServiceType, initialized: boolean): void;
}
