import type { AwsWrapperConfig, S3ServiceConfig, BaseAwsServiceConfig } from '../types';

/**
 * Helper functions for AWS configuration management
 */
export class AwsConfigHelper {
  /**
   * Create default AWS wrapper configuration
   */
  public static createDefaultConfig(region: string): AwsWrapperConfig {
    return {
      defaultRegion: region,
      enableLogging: true,
      logLevel: 'info',
    };
  }

  /**
   * Create S3 service configuration
   */
  public static createS3Config(
    region: string,
    defaultBucket?: string,
    options?: Partial<S3ServiceConfig>
  ): S3ServiceConfig {
    const config: S3ServiceConfig = {
      region,
      maxAttempts: 3,
      requestTimeout: 30000,
      ...options,
    };
    
    if (defaultBucket !== undefined) {
      (config as any).defaultBucket = defaultBucket;
    }
    
    return config;
  }

  /**
   * Merge configurations with defaults
   */
  public static mergeWithDefaults<T extends BaseAwsServiceConfig>(
    userConfig: Partial<T>,
    defaults: T
  ): T {
    return {
      ...defaults,
      ...userConfig,
    };
  }

  /**
   * Validate AWS region format
   */
  public static isValidRegion(region: string): boolean {
    const regionPattern = /^[a-z0-9-]+$/;
    return regionPattern.test(region) && region.length >= 8;
  }

  /**
   * Get environment variables for AWS configuration
   */
  public static getConfigFromEnv(): Partial<AwsWrapperConfig> {
    const config: any = {};

    if (process.env.AWS_REGION) {
      config.defaultRegion = process.env.AWS_REGION;
    }

    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      config.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        sessionToken: process.env.AWS_SESSION_TOKEN,
      };
    }

    return config as Partial<AwsWrapperConfig>;
  }
}
