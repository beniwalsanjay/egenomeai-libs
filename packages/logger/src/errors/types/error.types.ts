/**
 * @file Simplified Error Types
 * 
 * Simple, flexible types for distributed systems error handling.
 */

import type { ILogger } from '../../types';
import type { ErrorSeverity, ErrorType, HttpStatus } from '../enums/error.enums';

/**
 * Flexible error context that can be extended for any domain
 */
export interface ErrorContext extends Record<string, unknown> {
  /** Operation that failed */
  operation?: string;
  /** Component where error occurred */
  component?: string;
  /** User ID associated with the error */
  userId?: string;
  /** Request ID for correlation */
  requestId?: string;
  /** Additional structured data */
  data?: Record<string, unknown>;
  /** Timestamp when error occurred */
  timestamp?: Date;
}

/**
 * Options for creating errors - simple and flexible
 */
export interface ErrorOptions {
  /** Error message */
  message: string;
  /** Error type for automatic HTTP mapping */
  type?: ErrorType;
  /** Error severity */
  severity?: ErrorSeverity;
  /** Optional error code */
  code?: string | number;
  /** Optional context data */
  context?: ErrorContext;
  /** Original error that caused this error */
  cause?: Error;
  /** Whether to auto-log this error */
  autoLog?: boolean;
}

/**
 * Simplified error interface for distributed systems
 */
export interface ILoggableError extends Error {
  /** Error type */
  readonly type: ErrorType;
  /** Error severity */
  readonly severity: ErrorSeverity;
  /** HTTP status code (automatically mapped) */
  readonly httpStatus: HttpStatus;
  /** Error code */
  readonly code?: string | number;
  /** Error context */
  readonly context: ErrorContext;
  /** Original error that caused this one */
  readonly cause?: Error;

  /**
   * Log this error using the provided logger
   */
  log(logger?: ILogger): void;

  /**
   * Convert error to JSON for API responses
   */
  toJSON(): Record<string, unknown>;

  /**
   * Create a child error with additional context
   */
  withContext(additionalContext: Partial<ErrorContext>): ILoggableError;
}

/**
 * Error creation function type
 */
export type CreateErrorFunction = (options: ErrorOptions, logger?: ILogger) => ILoggableError;

/**
 * Simplified error handler interface for distributed systems
 * Focuses on standardization, observability, and maintainability
 */
export interface IErrorHandler {
  /**
   * Handle an error with logging and optional additional context
   * Maintains stack traces and provides structured logging for observability
   * 
   * @param error - The error to handle (can be Error or ILoggableError)
   * @param context - Additional context for distributed system tracing
   */
  handle(error: Error | ILoggableError, context?: ErrorContext): Promise<void>;

  /**
   * Create Express middleware for error handling
   * Automatically captures request context and handles standardized responses
   */
  createExpressMiddleware(): (err: Error, req: any, res: any, next: any) => Promise<void>;

  /**
   * Format error for standardized API response across services
   * Ensures consistent error response structure in distributed systems
   */
  formatErrorResponse(error: ILoggableError): Record<string, unknown>;
}