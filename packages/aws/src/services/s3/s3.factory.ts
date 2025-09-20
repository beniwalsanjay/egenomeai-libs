import { injectable } from 'inversify';
import { S3Service } from './s3.service';
import { S3ServiceConfig } from '../../types';

/**
 * Factory for creating S3 service instances
 */
@injectable()
export class S3ServiceFactory {
  /**
   * Create a new S3 service instance
   */
  public create(): S3Service {
    return new S3Service();
  }

  /**
   * Create and initialize S3 service
   */
  public async createAndInitialize(config: S3ServiceConfig): Promise<S3Service> {
    const service = this.create();
    await service.initialize(config);
    return service;
  }

  /**
   * Create S3 service with default configuration
   */
  public createWithDefaults(_region: string, _defaultBucket?: string): S3Service {
    const service = this.create();
    // Note: Service still needs to be initialized with proper config
    return service;
  }
}
