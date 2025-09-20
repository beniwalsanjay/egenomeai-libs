/**
 * @file Error Enums and Constants
 * 
 * Simplified error enums for distributed systems.
 */

/**
 * Error severity levels
 */
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high',
  CRITICAL = 'critical',
}

/**
 * Core error types for distributed systems
 */
export enum ErrorType {
  VALIDATION = 'validation',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  NOT_FOUND = 'not_found',
  CONFLICT = 'conflict',
  RATE_LIMIT = 'rate_limit',
  TIMEOUT = 'timeout',
  NETWORK = 'network',
  SERVICE_UNAVAILABLE = 'service_unavailable',
  BUSINESS = 'business',
  SYSTEM = 'system',
}

/**
 * HTTP status codes for web-related errors
 */
export enum HttpStatus {
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  UNPROCESSABLE_ENTITY = 422,
  TOO_MANY_REQUESTS = 429,
  INTERNAL_SERVER_ERROR = 500,
  SERVICE_UNAVAILABLE = 503,
  GATEWAY_TIMEOUT = 504,
}

/**
 * Automatic HTTP status mapping for error types
 */
export const ERROR_TYPE_TO_HTTP_STATUS: Record<ErrorType, HttpStatus> = {
  [ErrorType.VALIDATION]: HttpStatus.BAD_REQUEST,
  [ErrorType.AUTHENTICATION]: HttpStatus.UNAUTHORIZED,
  [ErrorType.AUTHORIZATION]: HttpStatus.FORBIDDEN,
  [ErrorType.NOT_FOUND]: HttpStatus.NOT_FOUND,
  [ErrorType.CONFLICT]: HttpStatus.CONFLICT,
  [ErrorType.RATE_LIMIT]: HttpStatus.TOO_MANY_REQUESTS,
  [ErrorType.TIMEOUT]: HttpStatus.GATEWAY_TIMEOUT,
  [ErrorType.NETWORK]: HttpStatus.BAD_REQUEST,
  [ErrorType.SERVICE_UNAVAILABLE]: HttpStatus.SERVICE_UNAVAILABLE,
  [ErrorType.BUSINESS]: HttpStatus.UNPROCESSABLE_ENTITY,
  [ErrorType.SYSTEM]: HttpStatus.INTERNAL_SERVER_ERROR,
};

/**
 * Log level mapping for error severities
 */
export const SEVERITY_TO_LOG_LEVEL = {
  [ErrorSeverity.LOW]: 'info',
  [ErrorSeverity.MEDIUM]: 'warn',
  [ErrorSeverity.HIGH]: 'error',
  [ErrorSeverity.CRITICAL]: 'error',
} as const;
