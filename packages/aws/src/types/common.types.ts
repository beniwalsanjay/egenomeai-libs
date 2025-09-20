/**
 * Common AWS configuration types and utilities
 */

/**
 * AWS region configuration
 */
export type AwsRegion = 
  | 'us-east-1' | 'us-east-2' | 'us-west-1' | 'us-west-2'
  | 'eu-west-1' | 'eu-west-2' | 'eu-west-3' | 'eu-central-1'
  | 'ap-southeast-1' | 'ap-southeast-2' | 'ap-northeast-1' | 'ap-northeast-2'
  | 'ca-central-1' | 'sa-east-1' | string; // Allow custom regions

/**
 * AWS credentials interface
 */
export interface AwsCredentials {
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly sessionToken?: string;
}

/**
 * Base AWS service configuration
 */
export interface BaseAwsServiceConfig {
  readonly region: AwsRegion;
  readonly credentials?: AwsCredentials;
  readonly endpoint?: string;
  readonly maxAttempts?: number;
  readonly requestTimeout?: number;
}

/**
 * Common error types for AWS services
 */
export interface AwsErrorInfo {
  readonly code: string;
  readonly message: string;
  readonly statusCode?: number;
  readonly requestId?: string;
  readonly service: string;
  readonly operation: string;
}

/**
 * Result wrapper for AWS operations
 */
export interface AwsResult<T> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: AwsErrorInfo;
  readonly metadata?: Record<string, unknown>;
}

/**
 * AWS service health check result
 */
export interface AwsServiceHealthCheck {
  readonly service: string;
  readonly healthy: boolean;
  readonly latency?: number;
  readonly lastChecked: Date;
  readonly error?: string;
}
