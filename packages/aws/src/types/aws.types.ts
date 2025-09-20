import type { BaseAwsServiceConfig } from './common.types';

/**
 * Available AWS services in the wrapper
 */
export type AwsServiceType = 's3' | 'dynamodb' | 'sqs' | 'sns' | 'lambda' | 'cognito';

/**
 * AWS wrapper configuration
 */
export interface AwsWrapperConfig {
  readonly defaultRegion: string;
  readonly credentials?: {
    readonly accessKeyId: string;
    readonly secretAccessKey: string;
    readonly sessionToken?: string;
  };
  readonly services?: Partial<Record<AwsServiceType, BaseAwsServiceConfig>>;
  readonly enableLogging?: boolean;
  readonly logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

/**
 * Service registry entry
 */
export interface ServiceRegistryEntry {
  readonly name: AwsServiceType;
  readonly instance: unknown;
  readonly config: BaseAwsServiceConfig;
  readonly initialized: boolean;
}

/**
 * AWS wrapper options for initialization
 */
export interface AwsWrapperOptions {
  readonly autoInitialize?: boolean;
  readonly services?: AwsServiceType[];
  readonly validateCredentials?: boolean;
}
