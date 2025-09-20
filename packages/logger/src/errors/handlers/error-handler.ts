/**
 * @file Simplified Error Handler
 * 
 * Standardized error handling for distributed systems with logging and observability.
 * Focuses on DRY principles, encapsulation, and maintaining stack traces.
 */

import { injectable } from 'inversify';
import 'reflect-metadata';
import type { Request, Response, NextFunction } from 'express';
import type { ILogger } from '../../types';
import type { ILoggableError, ErrorContext, IErrorHandler } from '../types';
import { ErrorType } from '../enums/error.enums';
import { LoggableError } from '../base/loggable-error';

/**
 * Simplified error handler for distributed systems
 * 
 * Key features:
 * - Standardization: Consistent error handling across services
 * - Observability: Structured logging with context preservation
 * - DRY: Reusable error handling logic
 * - Stack trace preservation: Maintains original error stack traces
 * - Encapsulation: Complex error logic abstracted into simple interface
 */
@injectable()
export class ErrorHandler implements IErrorHandler {
  private readonly logger: ILogger;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  /**
   * Handle an error with logging and context preservation
   * 
   * This method provides standardized error handling across distributed systems:
   * - Converts any Error to LoggableError for consistency
   * - Preserves stack traces through cause chaining
   * - Adds contextual information for observability
   * - Uses structured logging for better debugging
   */
  public async handle(error: Error | ILoggableError, context?: ErrorContext): Promise<void> {
    const loggableError = this.ensureLoggableError(error, context);
    
    // Log with structured data for observability in distributed systems
    loggableError.log(this.logger);
  }

  /**
   * Create Express middleware for standardized error handling
   * 
   * This middleware provides:
   * - Automatic request context capture
   * - Consistent error response format
   * - Stack trace preservation
   * - Request correlation through request IDs
   */
  public createExpressMiddleware() {
    return async (err: Error, req: Request, res: Response, _next: NextFunction): Promise<void> => {
      // Build request context for distributed system tracing
      const requestContext: ErrorContext = {
        operation: `${req.method} ${req.path}`,
        requestId: req.headers['x-request-id'] as string,
        userId: (req as { user?: { id?: string } }).user?.id,
        component: 'express-middleware',
      };

      // Handle the error with request context
      await this.handle(err, requestContext);

      // Send standardized response if not already sent
      if (!res.headersSent) {
        const loggableError = this.ensureLoggableError(err, requestContext);
        const responseData = this.formatErrorResponse(loggableError);
        res.status(loggableError.httpStatus).json(responseData);
      }
    };
  }

  /**
   * Format error for standardized API response across distributed systems
   * 
   * Provides consistent error response structure for:
   * - Client applications
   * - Service-to-service communication  
   * - API documentation
   * - Debugging and troubleshooting
   */
  public formatErrorResponse(error: ILoggableError): Record<string, unknown> {
    return {
      error: {
        message: error.message,
        type: error.type,
        code: error.code,
        timestamp: error.context.timestamp?.toISOString(),
        requestId: error.context.requestId,
        // Include additional context for debugging while hiding sensitive data
        context: {
          operation: error.context.operation,
          component: error.context.component,
        },
      },
    };
  }

  /**
   * Ensure error is a LoggableError with proper context and stack trace preservation
   * 
   * This method:
   * - Converts plain Error objects to LoggableError for consistency
   * - Preserves original stack traces via the cause property
   * - Adds or merges additional context for observability
   * - Maintains error type classification for proper handling
   */
  private ensureLoggableError(error: Error | ILoggableError, context?: ErrorContext): ILoggableError {
    if (this.isLoggableError(error)) {
      // If additional context provided, merge it
      return context ? error.withContext(context) : error;
    }
    
    // Convert plain Error to LoggableError while preserving stack trace
    return new LoggableError({
      message: error.message || 'Internal server error',
      type: ErrorType.SYSTEM,
      context: {
        timestamp: new Date(),
        ...context,
      },
      cause: error, // This preserves the original stack trace
      autoLog: false, // We handle logging explicitly
    }, this.logger);
  }

  /**
   * Check if error is already a loggable error
   */
  private isLoggableError(error: Error): error is ILoggableError {
    return 'type' in error && 'severity' in error && 'httpStatus' in error;
  }
}

/**
 * Factory function to create error handler for distributed systems
 * 
 * This provides a simple way to create standardized error handling
 * that can be shared across microservices and applications.
 * 
 * @param logger - The logger instance for structured logging
 * @returns Configured error handler with logging and observability
 */
export function createErrorHandler(logger: ILogger): ErrorHandler {
  return new ErrorHandler(logger);
}

