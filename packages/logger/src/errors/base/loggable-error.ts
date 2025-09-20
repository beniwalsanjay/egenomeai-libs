/**
 * @file Simplified Loggable Error
 * 
 * A simple, flexible error class for distributed systems.
 */

import type { ILogger } from '../../types';
import {
  ErrorSeverity,
  ErrorType,
  ERROR_TYPE_TO_HTTP_STATUS,
  SEVERITY_TO_LOG_LEVEL,
  type HttpStatus,
} from '../enums/error.enums';
import type { ErrorOptions, ErrorContext, ILoggableError } from '../types/error.types';

/**
 * Simple, flexible error class with integrated logging
 */
export class LoggableError extends Error implements ILoggableError {
  public readonly type: ErrorType;
  public readonly severity: ErrorSeverity;
  public readonly httpStatus: HttpStatus;
  public readonly code?: string | number;
  public readonly context: ErrorContext;
  public readonly cause?: Error;

  private readonly logger?: ILogger;
  private readonly autoLog: boolean;

  constructor(options: ErrorOptions, logger?: ILogger) {
    super(options.message);

    // Set error name to class name
    this.name = this.constructor.name;

    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }

    // Set properties with defaults
    this.type = options.type ?? ErrorType.SYSTEM;
    this.severity = options.severity ?? ErrorSeverity.MEDIUM;
    this.httpStatus = ERROR_TYPE_TO_HTTP_STATUS[this.type];
    this.code = options.code;
    this.cause = options.cause;
    this.logger = logger;
    this.autoLog = options.autoLog ?? this.shouldAutoLog();

    // Build context with timestamp
    this.context = {
      timestamp: new Date(),
      ...options.context,
    };

    // Auto-log if enabled and logger is provided
    if (this.autoLog && this.logger) {
      this.log(this.logger);
    }
  }

  /**
   * Log this error using the provided logger
   */
  public log(logger?: ILogger): void {
    const loggerInstance = logger || this.logger;
    if (!loggerInstance) {
      return;
    }

    const logLevel = SEVERITY_TO_LOG_LEVEL[this.severity] as 'info' | 'warn' | 'error';
    const logMessage = this.formatLogMessage();
    const logMetadata = this.formatLogMetadata();

    // Use appropriate log level based on severity
    switch (logLevel) {
      case 'info':
        loggerInstance.info(logMessage, logMetadata);
        break;
      case 'warn':
        loggerInstance.warn(logMessage, logMetadata);
        break;
      case 'error':
        loggerInstance.error(logMessage, logMetadata, this);
        break;
    }
  }

  /**
   * Convert error to JSON for API responses
   */
  public toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      severity: this.severity,
      httpStatus: this.httpStatus,
      code: this.code,
      context: this.context,
      cause: this.cause ? {
        name: this.cause.name,
        message: this.cause.message,
      } : undefined,
      timestamp: this.context.timestamp?.toISOString(),
    };
  }

  /**
   * Create a child error with additional context
   */
  public withContext(additionalContext: Partial<ErrorContext>): ILoggableError {
    const options: ErrorOptions = {
      message: this.message,
      type: this.type,
      severity: this.severity,
      code: this.code,
      context: {
        ...this.context,
        ...additionalContext,
      },
      cause: this,
      autoLog: this.autoLog,
    };

    return new LoggableError(options, this.logger);
  }

  /**
   * Format error message for logging
   */
  private formatLogMessage(): string {
    const parts = [
      `[${this.type.toUpperCase()}]`,
      `[${this.severity.toUpperCase()}]`,
      this.message,
    ];

    if (this.context.operation) {
      parts.splice(2, 0, `[${this.context.operation}]`);
    }

    return parts.join(' ');
  }

  /**
   * Format metadata for logging
   */
  private formatLogMetadata(): Record<string, unknown> {
    return {
      errorType: this.type,
      severity: this.severity,
      httpStatus: this.httpStatus,
      code: this.code,
      context: this.context,
      cause: this.cause ? {
        name: this.cause.name,
        message: this.cause.message,
      } : undefined,
    };
  }

  /**
   * Determine if error should be auto-logged
   */
  private shouldAutoLog(): boolean {
    // Auto-log medium severity and higher by default
    return this.severity === ErrorSeverity.MEDIUM || 
           this.severity === ErrorSeverity.HIGH || 
           this.severity === ErrorSeverity.CRITICAL;
  }
}

/**
 * Factory function for creating errors with a simple interface
 */
export function createError(options: ErrorOptions, logger?: ILogger): ILoggableError {
  return new LoggableError(options, logger);
}

/**
 * Common error creation helpers
 */
export const createValidationError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.VALIDATION, severity: ErrorSeverity.LOW, context }, logger);

export const createAuthenticationError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.AUTHENTICATION, severity: ErrorSeverity.MEDIUM, context }, logger);

export const createAuthorizationError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.AUTHORIZATION, severity: ErrorSeverity.MEDIUM, context }, logger);

export const createNotFoundError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.NOT_FOUND, severity: ErrorSeverity.LOW, context }, logger);

export const createConflictError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.CONFLICT, severity: ErrorSeverity.MEDIUM, context }, logger);

export const createRateLimitError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.RATE_LIMIT, severity: ErrorSeverity.MEDIUM, context }, logger);

export const createTimeoutError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.TIMEOUT, severity: ErrorSeverity.HIGH, context }, logger);

export const createNetworkError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.NETWORK, severity: ErrorSeverity.HIGH, context }, logger);

export const createServiceUnavailableError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.SERVICE_UNAVAILABLE, severity: ErrorSeverity.HIGH, context }, logger);

export const createBusinessError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.BUSINESS, severity: ErrorSeverity.MEDIUM, context }, logger);

export const createSystemError = (message: string, context?: ErrorContext, logger?: ILogger): ILoggableError =>
  createError({ message, type: ErrorType.SYSTEM, severity: ErrorSeverity.CRITICAL, context }, logger);