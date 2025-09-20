import type { AwsErrorInfo } from '../types';

/**
 * Custom AWS error class with structured error information
 */
export class AwsError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly requestId?: string;
  public readonly service: string;
  public readonly operation: string;
  public readonly originalError?: Error;

  constructor(errorInfo: AwsErrorInfo, originalError?: Error) {
    super(errorInfo.message);
    this.name = 'AwsError';
    this.code = errorInfo.code;
    this.service = errorInfo.service;
    this.operation = errorInfo.operation;
    
    // Handle optional properties safely
    if (errorInfo.statusCode !== undefined) {
      (this as any).statusCode = errorInfo.statusCode;
    }
    
    if (errorInfo.requestId !== undefined) {
      (this as any).requestId = errorInfo.requestId;
    }
    
    if (originalError !== undefined) {
      (this as any).originalError = originalError;
    }

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AwsError);
    }
  }

  /**
   * Convert to structured error info
   */
  public toErrorInfo(): AwsErrorInfo {
    const errorInfo: AwsErrorInfo = {
      code: this.code,
      message: this.message,
      service: this.service,
      operation: this.operation,
    };
    
    if (this.statusCode !== undefined) {
      (errorInfo as any).statusCode = this.statusCode;
    }
    
    if (this.requestId !== undefined) {
      (errorInfo as any).requestId = this.requestId;
    }
    
    return errorInfo;
  }

  /**
   * Check if error is retryable
   */
  public isRetryable(): boolean {
    const retryableCodes = [
      'ThrottledException',
      'ProvisionedThroughputExceededException',
      'ServiceUnavailable',
      'InternalServerError',
      'RequestTimeout',
    ];
    
    const retryableStatusCodes = [429, 500, 502, 503, 504];
    
    return (
      retryableCodes.includes(this.code) ||
      (this.statusCode !== undefined && retryableStatusCodes.includes(this.statusCode))
    );
  }

  /**
   * Create AWS error from generic error
   */
  public static fromError(error: Error, service: string, operation: string): AwsError {
    const errorInfo: AwsErrorInfo = {
      code: 'UnknownError',
      message: error.message || 'An unknown error occurred',
      service,
      operation,
    };

    // Extract AWS SDK error information if available
    const awsError = error as any;
    if (awsError.$metadata) {
      if (awsError.$metadata.httpStatusCode !== undefined) {
        (errorInfo as any).statusCode = awsError.$metadata.httpStatusCode;
      }
      if (awsError.$metadata.requestId !== undefined) {
        (errorInfo as any).requestId = awsError.$metadata.requestId;
      }
    }
    
    if (awsError.Code || awsError.code) {
      (errorInfo as any).code = awsError.Code || awsError.code;
    }

    return new AwsError(errorInfo, error);
  }
}
