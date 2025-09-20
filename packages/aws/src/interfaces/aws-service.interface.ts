import type { BaseAwsServiceConfig, AwsServiceHealthCheck, AwsResult } from '../types';

/**
 * Base interface for all AWS services
 */
export interface IAwsService {
  /**
   * Service name identifier
   */
  readonly serviceName: string;
  
  /**
   * Service configuration
   */
  readonly config: BaseAwsServiceConfig;
  
  /**
   * Initialize the service with configuration
   */
  initialize(config: BaseAwsServiceConfig): Promise<void>;
  
  /**
   * Check if the service is properly initialized
   */
  isInitialized(): boolean;
  
  /**
   * Perform health check on the service
   */
  healthCheck(): Promise<AwsResult<AwsServiceHealthCheck>>;
  
  /**
   * Cleanup resources and connections
   */
  destroy(): Promise<void>;
}

/**
 * Extended service interface with common operations
 */
export interface IAwsServiceExtended extends IAwsService {
  /**
   * Get service client instance (for advanced usage)
   */
  getClient(): unknown;
  
  /**
   * Get service configuration
   */
  getConfig(): BaseAwsServiceConfig;
  
  /**
   * Update service configuration
   */
  updateConfig(config: Partial<BaseAwsServiceConfig>): Promise<void>;
}
