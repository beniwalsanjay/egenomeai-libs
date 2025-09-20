import { injectable, inject } from 'inversify';
import { IAwsWrapper, IServiceRegistry, IAwsService } from '../interfaces';
import { AwsWrapperConfig, AwsServiceType, AwsResult, BaseAwsServiceConfig } from '../types';
import { AwsError } from './aws-error';
import { AWS_TYPES } from '../inversify/types/aws.types';

/**
 * Main AWS wrapper implementation
 */
@injectable()
export class AwsWrapper implements IAwsWrapper {
  private _config?: AwsWrapperConfig;
  private _initialized = false;

  constructor(
    @inject(AWS_TYPES.ServiceRegistry) private readonly serviceRegistry: IServiceRegistry
  ) {}

  /**
   * Initialize the AWS wrapper with configuration
   */
  public async initialize(config: AwsWrapperConfig): Promise<void> {
    try {
      this._config = { ...config };
      
      // Initialize requested services or all available services
      const servicesToInitialize = Array.isArray(config.services) 
        ? config.services 
        : this.getAvailableServices();
      
      for (const serviceType of servicesToInitialize) {
        await this.initializeService(serviceType);
      }
      
      this._initialized = true;
    } catch (error) {
      this._initialized = false;
      throw AwsError.fromError(
        error as Error,
        'AwsWrapper',
        'initialize'
      );
    }
  }

  /**
   * Get a specific AWS service instance
   */
  public getService<T extends IAwsService>(serviceType: AwsServiceType): T | null {
    if (!this._initialized) {
      throw new AwsError({
        code: 'WrapperNotInitialized',
        message: 'AWS wrapper is not initialized',
        service: 'AwsWrapper',
        operation: 'getService',
      });
    }

    return this.serviceRegistry.get<T>(serviceType);
  }

  /**
   * Check if a service is available and initialized
   */
  public isServiceAvailable(serviceType: AwsServiceType): boolean {
    if (!this._initialized) {
      return false;
    }

    const entry = this.serviceRegistry.getEntry(serviceType);
    return entry !== null && entry.initialized;
  }

  /**
   * Get all available services
   */
  public getAvailableServices(): AwsServiceType[] {
    return this.serviceRegistry.getServiceNames();
  }

  /**
   * Perform health check on all services
   */
  public async healthCheck(): Promise<AwsResult<Record<AwsServiceType, boolean>>> {
    try {
      if (!this._initialized) {
        return {
          success: false,
          error: {
            code: 'WrapperNotInitialized',
            message: 'AWS wrapper is not initialized',
            service: 'AwsWrapper',
            operation: 'healthCheck',
          },
        };
      }

      const results: Record<AwsServiceType, boolean> = {} as Record<AwsServiceType, boolean>;
      const services = this.serviceRegistry.getAll();

      for (const [serviceType, entry] of services) {
        try {
          if (entry.initialized) {
            const service = entry.instance as IAwsService;
            const healthResult = await service.healthCheck();
            results[serviceType] = healthResult.success && !!healthResult.data?.healthy;
          } else {
            results[serviceType] = false;
          }
        } catch (error) {
          results[serviceType] = false;
        }
      }

      return {
        success: true,
        data: results,
      };
    } catch (error) {
      return {
        success: false,
        error: AwsError.fromError(
          error as Error,
          'AwsWrapper',
          'healthCheck'
        ).toErrorInfo(),
      };
    }
  }

  /**
   * Cleanup all services and connections
   */
  public async destroy(): Promise<void> {
    try {
      this.serviceRegistry.clear();
      (this as any)._config = undefined;
      this._initialized = false;
    } catch (error) {
      throw AwsError.fromError(
        error as Error,
        'AwsWrapper',
        'destroy'
      );
    }
  }

  /**
   * Get wrapper configuration
   */
  public getConfig(): AwsWrapperConfig | undefined {
    return this._config;
  }

  /**
   * Check if wrapper is initialized
   */
  public isInitialized(): boolean {
    return this._initialized;
  }

  /**
   * Initialize a specific service
   */
  private async initializeService(serviceType: AwsServiceType): Promise<void> {
    const service = this.serviceRegistry.get(serviceType);
    if (!service) {
      throw new AwsError({
        code: 'ServiceNotFound',
        message: `Service ${serviceType} not found in registry`,
        service: 'AwsWrapper',
        operation: 'initializeService',
      });
    }

    const serviceConfig = this.getServiceConfig(serviceType);
    await service.initialize(serviceConfig);
    
    // Update registry with initialization status
    this.serviceRegistry.updateInitializationStatus(serviceType, true);
  }

  /**
   * Get service configuration from wrapper config
   */
  private getServiceConfig(serviceType: AwsServiceType): BaseAwsServiceConfig {
    if (!this._config) {
      throw new AwsError({
        code: 'WrapperNotInitialized',
        message: 'AWS wrapper configuration not found',
        service: 'AwsWrapper',
        operation: 'getServiceConfig',
      });
    }

    // Use service-specific config if available, otherwise use default config
    const serviceSpecificConfig = !Array.isArray(this._config.services) 
      ? this._config.services?.[serviceType] 
      : undefined;
    
    const baseConfig: BaseAwsServiceConfig = {
      region: serviceSpecificConfig?.region || this._config.defaultRegion,
      maxAttempts: serviceSpecificConfig?.maxAttempts || 3,
      requestTimeout: serviceSpecificConfig?.requestTimeout || 30000,
    };
    
    // Only add credentials if they exist
    const credentials = serviceSpecificConfig?.credentials || this._config.credentials;
    if (credentials) {
      (baseConfig as any).credentials = credentials;
    }
    
    // Only add endpoint if it exists
    const endpoint = serviceSpecificConfig?.endpoint;
    if (endpoint) {
      (baseConfig as any).endpoint = endpoint;
    }
    
    return baseConfig;
  }
}
