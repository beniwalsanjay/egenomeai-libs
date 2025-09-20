import { injectable } from 'inversify';
import { IAwsServiceExtended } from '../interfaces';
import { BaseAwsServiceConfig, AwsServiceHealthCheck, AwsResult } from '../types';
import { AwsError } from './aws-error';

/**
 * Abstract base class for all AWS services
 */
@injectable()
export abstract class BaseAwsService implements IAwsServiceExtended {
  protected _config?: BaseAwsServiceConfig;
  protected _client: unknown = undefined;
  protected _initialized = false;

  public abstract readonly serviceName: string;

  public get config(): BaseAwsServiceConfig {
    if (!this._config) {
      throw new AwsError({
        code: 'ServiceNotInitialized',
        message: `${this.serviceName} service is not initialized`,
        service: this.serviceName,
        operation: 'getConfig',
      });
    }
    return this._config;
  }

  /**
   * Initialize the service with configuration
   */
  public async initialize(config: BaseAwsServiceConfig): Promise<void> {
    try {
      // Validate configuration is provided
      if (!config || typeof config !== 'object') {
        throw new AwsError({
          code: 'InvalidConfiguration',
          message: `${this.serviceName} service configuration is required and must be an object`,
          service: this.serviceName,
          operation: 'initialize',
        });
      }

      // Validate required fields
      if (!config.region) {
        throw new AwsError({
          code: 'InvalidConfiguration',
          message: `${this.serviceName} service requires a valid region`,
          service: this.serviceName,
          operation: 'initialize',
        });
      }

      this._config = { ...config };
      await this.createClient();
      this._initialized = true;
    } catch (error) {
      this._initialized = false;
      throw AwsError.fromError(
        error as Error,
        this.serviceName,
        'initialize'
      );
    }
  }

  /**
   * Check if the service is properly initialized
   */
  public isInitialized(): boolean {
    return this._initialized && this._client !== undefined;
  }

  /**
   * Get service client instance
   */
  public getClient(): unknown {
    if (!this._client) {
      throw new AwsError({
        code: 'ServiceNotInitialized',
        message: `${this.serviceName} client is not initialized`,
        service: this.serviceName,
        operation: 'getClient',
      });
    }
    return this._client;
  }

  /**
   * Get service configuration
   */
  public getConfig(): BaseAwsServiceConfig {
    return this.config;
  }

  /**
   * Update service configuration
   */
  public async updateConfig(config: Partial<BaseAwsServiceConfig>): Promise<void> {
    if (!this._config) {
      throw new AwsError({
        code: 'ServiceNotInitialized',
        message: `${this.serviceName} service is not initialized`,
        service: this.serviceName,
        operation: 'updateConfig',
      });
    }

    this._config = { ...this._config, ...config };
    await this.createClient(); // Recreate client with new config
  }

  /**
   * Perform health check on the service
   */
  public async healthCheck(): Promise<AwsResult<AwsServiceHealthCheck>> {
    const startTime = Date.now();
    
    try {
      if (!this.isInitialized()) {
        return {
          success: false,
          error: {
            code: 'ServiceNotInitialized',
            message: `${this.serviceName} service is not initialized`,
            service: this.serviceName,
            operation: 'healthCheck',
          },
        };
      }

      await this.performHealthCheck();
      
      const latency = Date.now() - startTime;
      
      return {
        success: true,
        data: {
          service: this.serviceName,
          healthy: true,
          latency,
          lastChecked: new Date(),
        },
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      
      return {
        success: false,
        data: {
          service: this.serviceName,
          healthy: false,
          latency,
          lastChecked: new Date(),
          error: (error as Error).message,
        },
        error: AwsError.fromError(
          error as Error,
          this.serviceName,
          'healthCheck'
        ).toErrorInfo(),
      };
    }
  }

  /**
   * Cleanup resources and connections
   */
  public async destroy(): Promise<void> {
    try {
      await this.cleanup();
      this._client = undefined;
      (this as any)._config = undefined;
      this._initialized = false;
    } catch (error) {
      throw AwsError.fromError(
        error as Error,
        this.serviceName,
        'destroy'
      );
    }
  }

  /**
   * Create the AWS service client - to be implemented by subclasses
   */
  protected abstract createClient(): Promise<void>;

  /**
   * Perform service-specific health check - to be implemented by subclasses
   */
  protected abstract performHealthCheck(): Promise<void>;

  /**
   * Service-specific cleanup - to be implemented by subclasses
   */
  protected abstract cleanup(): Promise<void>;

  /**
   * Helper method to wrap AWS operations with error handling
   */
  protected async executeOperation<T>(
    operation: string,
    executor: () => Promise<T>
  ): Promise<AwsResult<T>> {
    try {
      const result = await executor();
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: AwsError.fromError(
          error as Error,
          this.serviceName,
          operation
        ).toErrorInfo(),
      };
    }
  }
}
