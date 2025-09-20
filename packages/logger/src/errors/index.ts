/**
 * @file Simplified Errors Index
 * 
 * Clean, simple exports for the refactored error handling system.
 */

// Core error types and enums
export { ErrorType, ErrorSeverity, HttpStatus } from './enums/error.enums';

// Core error types and interfaces
export type {
  ErrorContext,
  ErrorOptions,
  ILoggableError,
  CreateErrorFunction,
  IErrorHandler,
} from './types';

// Base error class and factory functions
export {
  LoggableError,
  createError,
  createValidationError,
  createAuthenticationError,
  createAuthorizationError,
  createNotFoundError,
  createConflictError,
  createRateLimitError,
  createTimeoutError,
  createNetworkError,
  createServiceUnavailableError,
  createBusinessError,
  createSystemError,
} from './base';

// Error handlers
export { 
  ErrorHandler, 
  createErrorHandler,
} from './handlers';