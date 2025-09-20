import type { AwsWrapperConfig, AwsServiceType, AwsResult } from '../types';
import type { IAwsService } from './aws-service.interface';

/**
 * Main AWS wrapper interface
 */
export interface IAwsWrapper {
  /**
   * Initialize the AWS wrapper with configuration
   */
  initialize(config: AwsWrapperConfig): Promise<void>;
  
  /**
   * Get a specific AWS service instance
   */
  getService<T extends IAwsService>(serviceType: AwsServiceType): T | null;
  
  /**
   * Check if a service is available and initialized
   */
  isServiceAvailable(serviceType: AwsServiceType): boolean;
  
  /**
   * Get all available services
   */
  getAvailableServices(): AwsServiceType[];
  
  /**
   * Perform health check on all services
   */
  healthCheck(): Promise<AwsResult<Record<AwsServiceType, boolean>>>;
  
  /**
   * Cleanup all services and connections
   */
  destroy(): Promise<void>;
}
